import { Prisma } from "@prisma/client";
import {
  CANCELLATION_REASONS,
  type CancellationReason,
} from "@/lib/account/schemas";
import { fail, ok, type ActionResult } from "@/lib/action";
import { normalizePhone } from "@/lib/booking/phone";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import { canViewBooking } from "@/server/domain/bookingAccess";
import { canTransition } from "@/server/domain/bookingState";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function startOfTodayUtc(): number {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

export interface ProfileUpdateInput {
  fullName: string;
  phone?: string;
  preferredCurrency: "INR" | "JPY";
}

export async function updateProfileForUser(
  userId: string,
  userEmail: string,
  input: ProfileUpdateInput
): Promise<
  ActionResult<{
    fullName: string;
    phone: string | null;
    preferredCurrency: "INR" | "JPY";
  }>
> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 120) {
    return fail(messages.booking.checkForm(), {
      fullName: "Enter your full name.",
    });
  }

  const rawPhone = (input.phone ?? "").trim();
  let phone: string | null = null;
  if (rawPhone) {
    const normalized = normalizePhone(rawPhone);
    if (!normalized.ok) {
      return fail(messages.booking.phoneInvalid(), {
        phone: messages.booking.phoneInvalid(),
      });
    }
    phone = normalized.phone;
  }

  if (input.preferredCurrency !== "INR" && input.preferredCurrency !== "JPY") {
    return fail(messages.booking.checkForm(), {
      preferredCurrency: "Choose INR or JPY.",
    });
  }

  try {
    await getPrisma().profile.upsert({
      where: { id: userId },
      update: {
        fullName,
        phone,
        preferredCurrency: input.preferredCurrency,
      },
      create: {
        id: userId,
        email: userEmail || null,
        fullName,
        phone,
        preferredCurrency: input.preferredCurrency,
        role: "user",
      },
    });
    return ok({ fullName, phone, preferredCurrency: input.preferredCurrency });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function toggleWishlistForUser(
  userId: string,
  tripId: string
): Promise<ActionResult<{ saved: boolean }>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());
  if (!UUID_REGEX.test(tripId)) {
    return fail(messages.common.genericFailure());
  }

  try {
    const prisma = getPrisma();
    const trip = await prisma.trip.findFirst({
      where: {
        id: tripId,
        status: "PUBLISHED",
        country: { isActive: true },
      },
      select: { id: true },
    });
    if (!trip) return fail(messages.common.genericFailure());

    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_tripId: { userId, tripId } },
    });

    if (existing) {
      await prisma.wishlistItem.delete({
        where: { userId_tripId: { userId, tripId } },
      });
      return ok({ saved: false });
    }

    try {
      await prisma.wishlistItem.create({ data: { userId, tripId } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return ok({ saved: true });
      }
      throw error;
    }
    return ok({ saved: true });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export interface CancelBookingServiceInput {
  ref: string;
  reason: string;
  otherReason?: string;
}

export async function cancelBookingForUser(
  userId: string,
  role: string,
  input: CancelBookingServiceInput
): Promise<ActionResult<{ ref: string; slug: string; hadPayments: boolean }>> {
  if (!isDatabaseConfigured()) {
    return fail(messages.booking.cancelFailure());
  }

  const reason = input.reason.trim();
  if (!CANCELLATION_REASONS.includes(reason as CancellationReason)) {
    return fail(messages.booking.checkForm(), {
      reason: "Choose a reason for cancelling.",
    });
  }
  const otherReason = (input.otherReason ?? "").trim();
  if (reason === "Other" && otherReason.length < 3) {
    return fail(messages.booking.checkForm(), {
      otherReason: "Tell us a little more.",
    });
  }
  const storedReason = reason === "Other" ? `Other: ${otherReason}` : reason;

  try {
    const prisma = getPrisma();
    const booking = await prisma.booking.findUnique({
      where: { ref: input.ref.trim() },
      select: {
        id: true,
        userId: true,
        status: true,
        adults: true,
        children: true,
        departureId: true,
        departure: { select: { startDate: true } },
        trip: { select: { slug: true } },
        _count: { select: { payments: true } },
      },
    });

    if (!booking) return fail(messages.booking.cancelFailure());
    if (!canViewBooking(booking.userId, { id: userId, role })) {
      return fail(messages.booking.cancelFailure());
    }
    if (booking.status === "CANCELLED") {
      return fail(messages.booking.cancelAlready());
    }
    if (!canTransition(booking.status, "CANCELLED")) {
      return fail(messages.booking.cancelNotAllowed());
    }
    if (
      new Date(booking.departure.startDate).getTime() <= startOfTodayUtc()
    ) {
      return fail(messages.booking.cancelNotAllowed());
    }

    const seats = booking.adults + booking.children;

    const result = await prisma.$transaction(
      async (tx): Promise<ActionResult<{ ref: string; slug: string; hadPayments: boolean }>> => {
        const updated = await tx.$executeRaw`
          update public.bookings
          set status = 'CANCELLED',
              cancelled_reason = ${storedReason},
              cancelled_at = now(),
              updated_at = now()
          where id = ${booking.id}::uuid
            and status in ('PENDING', 'CONFIRMED')
        `;
        if (updated === 0) {
          return fail(messages.booking.cancelAlready());
        }

        await tx.$executeRaw`
          update public.departures
          set seats_booked = greatest(0, seats_booked - ${seats}),
              updated_at = now()
          where id = ${booking.departureId}::uuid
        `;

        return ok({
          ref: input.ref.trim(),
          slug: booking.trip.slug,
          hadPayments: booking._count.payments > 0,
        });
      },
      { timeout: 10000, maxWait: 5000 }
    );

    return result;
  } catch {
    return fail(messages.booking.cancelFailure());
  }
}

export interface SubmitReviewServiceInput {
  ref: string;
  rating: number;
  title?: string;
  body: string;
}

export async function submitReviewForUser(
  userId: string,
  input: SubmitReviewServiceInput
): Promise<ActionResult<{ reviewId: string; status: "PENDING"; slug: string }>> {
  if (!isDatabaseConfigured()) return fail(messages.review.failure());

  const rating = input.rating;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return fail(messages.booking.checkForm(), {
      rating: "Choose a star rating.",
    });
  }
  const title = (input.title ?? "").trim();
  if (title.length > 120) {
    return fail(messages.booking.checkForm(), {
      title: "Title is too long.",
    });
  }
  const body = input.body.trim();
  if (body.length < 20 || body.length > 1000) {
    return fail(messages.booking.checkForm(), {
      body:
        body.length < 20
          ? "Review must be at least 20 characters."
          : "Review must be 1000 characters or fewer.",
    });
  }

  try {
    const prisma = getPrisma();
    const booking = await prisma.booking.findUnique({
      where: { ref: input.ref.trim() },
      select: {
        id: true,
        userId: true,
        status: true,
        tripId: true,
        trip: { select: { slug: true } },
      },
    });

    if (!booking || booking.userId !== userId) {
      return fail(messages.review.notAllowed());
    }
    if (booking.status !== "COMPLETED") {
      return fail(messages.review.notCompleted());
    }

    const existing = await prisma.review.findUnique({
      where: { bookingId: booking.id },
      select: { id: true },
    });
    if (existing) return fail(messages.review.alreadyReviewed());

    try {
      const review = await prisma.review.create({
        data: {
          tripId: booking.tripId,
          userId,
          bookingId: booking.id,
          rating,
          title: title || null,
          body,
          status: "PENDING",
        },
        select: { id: true },
      });
      return ok({
        reviewId: review.id,
        status: "PENDING",
        slug: booking.trip.slug,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return fail(messages.review.alreadyReviewed());
      }
      throw error;
    }
  } catch {
    return fail(messages.review.failure());
  }
}
