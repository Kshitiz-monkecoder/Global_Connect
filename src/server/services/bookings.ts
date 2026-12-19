import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { Currency } from "@/config/currency";
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_SPECIAL_REQUESTS,
  MAX_TRAVELLERS,
  travellerKindForAge,
} from "@/config/booking";
import { fail, ok, type ActionResult } from "@/lib/action";
import { normalizePhone } from "@/lib/booking/phone";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import { calculateTotal } from "@/server/domain/pricing";

export interface BookingTravellerInput {
  fullName: string;
  age: number;
  passportNumber?: string | null;
  nationality?: string | null;
}

export interface CreateBookingRequestInput {
  userId: string;
  userEmail: string;
  slug: string;
  departureId: string;
  adults: number;
  children: number;
  currency: Currency;
  contactName: string;
  contactPhone: string;
  travellers: BookingTravellerInput[];
  specialRequests?: string | null;
  idempotencyKey: string;
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const MAX_REF_ATTEMPTS = 5;

function generateBookingRef(): string {
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  }
  return `GC-${suffix}`;
}

interface IdempotencyRow {
  ref: string;
  slug: string;
  userId: string;
}

async function findIdempotentBooking(
  idempotencyKey: string
): Promise<IdempotencyRow | null> {
  const rows = await getPrisma().$queryRaw<IdempotencyRow[]>`
    select
      b.ref,
      b.user_id::text as "userId",
      t.slug
    from public.bookings b
    join public.trips t on t.id = b.trip_id
    where b.idempotency_key = ${idempotencyKey}
    limit 1
  `;
  return rows[0] ?? null;
}

function isPrefixedFieldError(error: unknown, field: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  return error.message.toLowerCase().includes(field.toLowerCase());
}

export async function createBookingRequest(
  input: CreateBookingRequestInput
): Promise<ActionResult<{ ref: string; slug: string }>> {
  if (!isDatabaseConfigured()) {
    return fail(messages.common.genericFailure());
  }

  const key = input.idempotencyKey.trim();
  if (key.length < 8 || key.length > 120) {
    return fail(messages.booking.checkForm(), {
      idempotencyKey: "Refresh the page and try again.",
    });
  }

  const contactName = input.contactName.trim();
  if (contactName.length < 2 || contactName.length > 100) {
    return fail(messages.booking.checkForm(), {
      contactName: "Enter the lead contact's full name.",
    });
  }

  const phone = normalizePhone(input.contactPhone);
  if (!phone.ok) {
    return fail(messages.booking.phoneInvalid(), {
      contactPhone: messages.booking.phoneInvalid(),
    });
  }

  const email = input.userEmail.trim();
  if (!email) {
    return fail(messages.common.authRequired());
  }

  if (
    !Number.isInteger(input.adults) ||
    input.adults < 1 ||
    input.adults > MAX_ADULTS
  ) {
    return fail(messages.booking.checkForm(), {
      adults: `Adults must be between 1 and ${MAX_ADULTS}.`,
    });
  }
  if (
    !Number.isInteger(input.children) ||
    input.children < 0 ||
    input.children > MAX_CHILDREN
  ) {
    return fail(messages.booking.checkForm(), {
      children: `Children must be between 0 and ${MAX_CHILDREN}.`,
    });
  }
  if (input.adults + input.children > MAX_TRAVELLERS) {
    return fail(messages.booking.checkForm(), {
      travellers: `You can book up to ${MAX_TRAVELLERS} travellers at once.`,
    });
  }
  if (input.travellers.length !== input.adults + input.children) {
    return fail(messages.booking.travellersRequired(), {
      travellers: messages.booking.travellersRequired(),
    });
  }

  const cleanedTravellers = input.travellers.map((traveller, index) => {
    const fullName = traveller.fullName.trim();
    const passportNumber =
      typeof traveller.passportNumber === "string"
        ? traveller.passportNumber.trim()
        : "";
    const nationality =
      typeof traveller.nationality === "string"
        ? traveller.nationality.trim()
        : "";
    return {
      index,
      fullName,
      age: traveller.age,
      passportNumber,
      nationality,
      kind: travellerKindForAge(traveller.age),
    };
  });

  for (const traveller of cleanedTravellers) {
    if (traveller.fullName.length < 2 || traveller.fullName.length > 120) {
      return fail(messages.booking.checkForm(), {
        [`travellers.${traveller.index}.fullName`]:
          "Enter the traveller's full name as on their passport.",
      });
    }
    if (
      !Number.isInteger(traveller.age) ||
      traveller.age < 0 ||
      traveller.age > 120
    ) {
      return fail(messages.booking.checkForm(), {
        [`travellers.${traveller.index}.age`]: "Enter a valid age.",
      });
    }
    if (traveller.passportNumber.length > 30) {
      return fail(messages.booking.checkForm(), {
        [`travellers.${traveller.index}.passportNumber`]:
          "Passport number is too long.",
      });
    }
    if (traveller.nationality.length > 60) {
      return fail(messages.booking.checkForm(), {
        [`travellers.${traveller.index}.nationality`]:
          "Nationality is too long.",
      });
    }
  }

  const adultKinds = cleanedTravellers.filter(
    (traveller) => traveller.kind === "ADULT"
  ).length;
  const childKinds = cleanedTravellers.length - adultKinds;
  if (adultKinds !== input.adults || childKinds !== input.children) {
    return fail(messages.booking.travellersMismatch(), {
      travellers: messages.booking.travellersMismatch(),
    });
  }

  const specialRequests =
    typeof input.specialRequests === "string"
      ? input.specialRequests.trim()
      : "";
  if (specialRequests.length > MAX_SPECIAL_REQUESTS) {
    return fail(messages.booking.specialRequestsLong(), {
      specialRequests: messages.booking.specialRequestsLong(),
    });
  }

  const prisma = getPrisma();

  try {
    const existing = await findIdempotentBooking(key);
    if (existing) {
      if (existing.userId !== input.userId) {
        return fail(messages.common.genericFailure());
      }
      return ok({ ref: existing.ref, slug: existing.slug });
    }
  } catch {
    return fail(messages.common.genericFailure());
  }

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  for (let attempt = 0; attempt < MAX_REF_ATTEMPTS; attempt += 1) {
    try {
      const result = await prisma.$transaction(
        async (tx): Promise<ActionResult<{ ref: string; slug: string }>> => {
          const pendingCount = await tx.booking.count({
            where: {
              userId: input.userId,
              status: "PENDING",
              createdAt: { gte: new Date(Date.now() - RATE_WINDOW_MS) },
            },
          });
          if (pendingCount >= RATE_LIMIT) {
            return fail(messages.booking.rateLimited());
          }

          const trip = await tx.trip.findUnique({
            where: { slug: input.slug },
            select: {
              id: true,
              slug: true,
              status: true,
              country: { select: { isActive: true } },
              prices: {
                select: { currency: true, adult: true, child: true },
              },
            },
          });

          if (
            !trip ||
            trip.status !== "PUBLISHED" ||
            !trip.country.isActive
          ) {
            return fail(messages.booking.departureUnavailable());
          }

          const departure = await tx.departure.findUnique({
            where: { id: input.departureId },
            select: {
              id: true,
              tripId: true,
              startDate: true,
              seatsTotal: true,
              seatsBooked: true,
              status: true,
              priceOverrides: true,
            },
          });

          if (
            !departure ||
            departure.tripId !== trip.id ||
            departure.status !== "OPEN" ||
            new Date(departure.startDate).getTime() <= todayUtc
          ) {
            return fail(messages.booking.departureUnavailable());
          }

          const travellerCount = input.adults + input.children;
          let total;
          try {
            total = calculateTotal({
              adults: input.adults,
              children: input.children,
              trip: { prices: trip.prices },
              departure: { priceOverrides: departure.priceOverrides },
              currency: input.currency,
            });
          } catch {
            return fail(messages.booking.currencyUnavailable(), {
              currency: messages.booking.currencyUnavailable(),
            });
          }

          const seatsUpdated = await tx.$executeRaw`
            update public.departures
            set seats_booked = seats_booked + ${travellerCount},
                updated_at = now()
            where id = ${departure.id}::uuid
              and status = 'OPEN'
              and start_date > current_date
              and seats_booked + ${travellerCount} <= seats_total
          `;

          if (seatsUpdated === 0) {
            const fresh = await tx.departure.findUnique({
              where: { id: departure.id },
              select: {
                seatsTotal: true,
                seatsBooked: true,
                startDate: true,
              },
            });
            const seatsLeft = fresh
              ? Math.max(0, fresh.seatsTotal - fresh.seatsBooked)
              : 0;
            return fail(messages.booking.failure(), {
              seats:
                seatsLeft > 0 ? `Only ${seatsLeft} seats left` : "Sold out",
            });
          }

          const ref = generateBookingRef();
          const booking = await tx.booking.create({
            data: {
              ref,
              userId: input.userId,
              tripId: trip.id,
              departureId: departure.id,
              adults: input.adults,
              children: input.children,
              currency: input.currency,
              pricePerAdult: total.adultPrice,
              pricePerChild: total.childPrice,
              totalAmount: total.total,
              status: "PENDING",
              paymentStatus: "UNPAID",
              contactName,
              contactEmail: email,
              contactPhone: phone.phone,
              specialRequests: specialRequests || null,
              travellers: {
                create: cleanedTravellers.map((traveller) => ({
                  fullName: traveller.fullName,
                  age: traveller.age,
                  kind: traveller.kind,
                  passportNumber: traveller.passportNumber || null,
                  nationality: traveller.nationality || "India",
                })),
              },
            },
            select: { id: true, ref: true },
          });

          await tx.$executeRaw`
            update public.bookings
            set idempotency_key = ${key}
            where id = ${booking.id}::uuid
          `;

          return ok({ ref: booking.ref, slug: trip.slug });
        },
        { timeout: 10000, maxWait: 5000 }
      );

      return result;
    } catch (error) {
      try {
        const existing = await findIdempotentBooking(key);
        if (existing) {
          if (existing.userId !== input.userId) {
            return fail(messages.common.genericFailure());
          }
          return ok({ ref: existing.ref, slug: existing.slug });
        }
      } catch {
        return fail(messages.common.genericFailure());
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        isPrefixedFieldError(error, "ref")
      ) {
        continue;
      }

      return fail(messages.common.genericFailure());
    }
  }

  return fail(messages.common.genericFailure());
}
