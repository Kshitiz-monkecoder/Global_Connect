import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrisma } from "@/lib/prisma";
import { messages } from "@/lib/messages";
import {
  createBookingRequest,
  type BookingTravellerInput,
} from "@/server/services/bookings";
import {
  cancelBookingForUser,
  submitReviewForUser,
  toggleWishlistForUser,
  updateProfileForUser,
} from "@/server/services/account";

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const suite = TEST_DATABASE_URL ? describe : describe.skip;
const TRIP_SLUG = "kerala-backwaters-bliss";
let dayOffset = 0;

function nextDate(): Date {
  const date = new Date(Date.UTC(2031, 0, 1 + dayOffset));
  dayOffset += 1;
  return date;
}

function travellers(adults: number): BookingTravellerInput[] {
  return Array.from({ length: adults }, (_, index) => ({
    fullName: `Account Test Adult ${index + 1}`,
    age: 34,
    passportNumber: "",
    nationality: "India",
  }));
}

async function createProfile(label: string) {
  const id = randomUUID();
  const email = `${label}-${id.slice(0, 8)}@test.local`;
  await getPrisma().$executeRaw`
    insert into auth.users (id, email)
    values (${id}::uuid, ${email})
  `;
  return getPrisma().profile.upsert({
    where: { id },
    update: {},
    create: { id, email, fullName: `Test ${label}`, role: "user" },
  });
}

async function setupBooking(label: string, seatsTotal = 10, adults = 2) {
  const trip = await getPrisma().trip.findUniqueOrThrow({
    where: { slug: TRIP_SLUG },
    include: { prices: true },
  });
  const departure = await getPrisma().departure.create({
    data: {
      tripId: trip.id,
      startDate: nextDate(),
      seatsTotal,
      seatsBooked: 0,
      status: "OPEN",
    },
  });
  const user = await createProfile(label);
  const result = await createBookingRequest({
    userId: user.id,
    userEmail: user.email ?? "",
    slug: TRIP_SLUG,
    departureId: departure.id,
    adults,
    children: 0,
    currency: "INR",
    contactName: "Account Test Contact",
    contactPhone: "+91 98765 43210",
    travellers: travellers(adults),
    specialRequests: null,
    idempotencyKey: randomUUID(),
  });
  if (!result.ok) throw new Error(result.error);
  return { trip, departure, user, ref: result.data.ref };
}

suite("account services integration", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
  });

  afterAll(async () => {
    try {
      await getPrisma().$disconnect();
    } catch {
      // ignore
    }
  });

  it("cancels once, releases seats, and rejects non-owner and duplicate cancels", async () => {
    const { departure, user, ref } = await setupBooking("cancel", 10, 2);
    const other = await createProfile("cancel-other");

    const nonOwner = await cancelBookingForUser(
      other.id,
      "user",
      { ref, reason: "Change of plans" }
    );
    expect(nonOwner.ok).toBe(false);

    const before = await getPrisma().departure.findUniqueOrThrow({
      where: { id: departure.id },
    });
    expect(before.seatsBooked).toBe(2);

    const cancelled = await cancelBookingForUser(
      user.id,
      "user",
      { ref, reason: "Change of plans" }
    );
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      expect(cancelled.data.hadPayments).toBe(false);
    }

    const after = await getPrisma().departure.findUniqueOrThrow({
      where: { id: departure.id },
    });
    expect(after.seatsBooked).toBe(0);

    const stored = await getPrisma().booking.findUniqueOrThrow({
      where: { ref },
    });
    expect(stored.status).toBe("CANCELLED");
    expect(stored.cancelledReason).toBe("Change of plans");
    expect(stored.cancelledAt).not.toBeNull();

    const second = await cancelBookingForUser(
      user.id,
      "user",
      { ref, reason: "Health" }
    );
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toBe(messages.booking.cancelAlready());
    }
    const afterSecond = await getPrisma().departure.findUniqueOrThrow({
      where: { id: departure.id },
    });
    expect(afterSecond.seatsBooked).toBe(0);
  });

  it("reports hadPayments when a payment was recorded", async () => {
    const { user, ref } = await setupBooking("cancel-paid", 10, 1);
    const booking = await getPrisma().booking.findUniqueOrThrow({
      where: { ref },
    });
    await getPrisma().payment.create({
      data: {
        bookingId: booking.id,
        currency: booking.currency,
        amount: 5000,
        kind: "PAYMENT",
        method: "CASH",
        recordedById: user.id,
      },
    });

    const result = await cancelBookingForUser(
      user.id,
      "user",
      { ref, reason: "Other", otherReason: "Dates moved" }
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.hadPayments).toBe(true);
    }
    const stored = await getPrisma().booking.findUniqueOrThrow({
      where: { ref },
    });
    expect(stored.cancelledReason).toBe("Other: Dates moved");
  });

  it("allows one PENDING review only for the owner's completed booking", async () => {
    const { user, ref } = await setupBooking("review", 10, 1);
    const other = await createProfile("review-other");
    const body = "A wonderful trip with excellent guides and smooth logistics.";

    const notOwner = await submitReviewForUser(other.id, {
      ref,
      rating: 5,
      title: "Great",
      body,
    });
    expect(notOwner.ok).toBe(false);

    const notCompleted = await submitReviewForUser(user.id, {
      ref,
      rating: 5,
      title: "Great",
      body,
    });
    expect(notCompleted.ok).toBe(false);
    if (!notCompleted.ok) {
      expect(notCompleted.error).toBe(messages.review.notCompleted());
    }

    const booking = await getPrisma().booking.findUniqueOrThrow({
      where: { ref },
    });
    await getPrisma().booking.update({
      where: { id: booking.id },
      data: { status: "COMPLETED" },
    });

    const first = await submitReviewForUser(user.id, {
      ref,
      rating: 5,
      title: "Great",
      body,
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.data.status).toBe("PENDING");
    }

    const stored = await getPrisma().review.findUniqueOrThrow({
      where: { bookingId: booking.id },
    });
    expect(stored.status).toBe("PENDING");
    expect(stored.rating).toBe(5);
    expect(stored.userId).toBe(user.id);

    const second = await submitReviewForUser(user.id, {
      ref,
      rating: 4,
      body,
    });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toBe(messages.review.alreadyReviewed());
    }
    const count = await getPrisma().review.count({
      where: { bookingId: booking.id },
    });
    expect(count).toBe(1);
  });

  it("toggles wishlist persistence for a published trip", async () => {
    const user = await createProfile("wishlist");
    const trip = await getPrisma().trip.findUniqueOrThrow({
      where: { slug: TRIP_SLUG },
      select: { id: true },
    });

    const added = await toggleWishlistForUser(user.id, trip.id);
    expect(added).toEqual({ ok: true, data: { saved: true } });
    expect(
      await getPrisma().wishlistItem.findUnique({
        where: { userId_tripId: { userId: user.id, tripId: trip.id } },
      })
    ).not.toBeNull();

    const removed = await toggleWishlistForUser(user.id, trip.id);
    expect(removed).toEqual({ ok: true, data: { saved: false } });
    expect(
      await getPrisma().wishlistItem.findUnique({
        where: { userId_tripId: { userId: user.id, tripId: trip.id } },
      })
    ).toBeNull();
  });

  it("updates profile name, normalised phone and preferred currency", async () => {
    const user = await createProfile("profile");
    const result = await updateProfileForUser(
      user.id,
      user.email ?? "",
      {
        fullName: "Mika Tanaka",
        phone: "090-1234-5678",
        preferredCurrency: "JPY",
      }
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.phone).toBe("+819012345678");
      expect(result.data.preferredCurrency).toBe("JPY");
    }
    const stored = await getPrisma().profile.findUniqueOrThrow({
      where: { id: user.id },
    });
    expect(stored.fullName).toBe("Mika Tanaka");
    expect(stored.phone).toBe("+819012345678");
    expect(stored.preferredCurrency).toBe("JPY");

    const invalidPhone = await updateProfileForUser(
      user.id,
      user.email ?? "",
      { fullName: "Mika Tanaka", phone: "123", preferredCurrency: "JPY" }
    );
    expect(invalidPhone.ok).toBe(false);
  });
});
