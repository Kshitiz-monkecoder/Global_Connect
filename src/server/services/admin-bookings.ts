import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import {
  MAX_SPECIAL_REQUESTS,
  MAX_TRAVELLERS,
  travellerKindForAge,
} from "@/config/booking";
import { fail, ok, type ActionResult } from "@/lib/action";
import {
  BOOKING_STATUS_LABELS,
  type BookingNoteInput,
  type BookingStatusActionInput,
  type CreateAdminBookingInput,
  type CreateClientAccountInput,
  type MoveBookingDepartureInput,
} from "@/lib/admin/bookings";
import { normalizePhone } from "@/lib/booking/phone";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/server/audit";
import { allowedNext, canTransition } from "@/server/domain/bookingState";
import { calculateTotal } from "@/server/domain/pricing";
import { findBookingClientByEmail } from "@/server/queries/admin-bookings";
import type {
  AdminBookingClient,
  AdminBookingStatus,
} from "@/types/admin-bookings";

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateBookingRef(): string {
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  }
  return `GC-${suffix}`;
}

function todayUtc(): number {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

export interface BookingActionContext {
  id: string;
  ref: string;
  tripId: string;
  tripSlug: string;
  countrySlug: string;
}

export interface BookingStatusMutationResult extends BookingActionContext {
  status: AdminBookingStatus;
  statusLabel: string;
  hadPayments: boolean;
}

export interface BookingMoveResult extends BookingActionContext {
  departureId: string;
  departureDate: string;
}

export interface BookingNoteResult extends BookingActionContext {
  noteId: string;
}

export interface AdminBookingCreatedResult extends BookingActionContext {
  departureId: string;
}

export async function findClientByEmailForAdmin(
  email: string
): Promise<ActionResult<{ found: boolean; client: AdminBookingClient | null }>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const profile = await findBookingClientByEmail(email);
  if (!profile) return ok({ found: false, client: null });
  if (!profile.isActive) {
    return fail("This client account is disabled.", {
      email: "This client account is disabled.",
    });
  }
  return ok({
    found: true,
    client: {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      phone: profile.phone,
    },
  });
}

export async function createClientAccountForAdmin(
  actorId: string,
  input: CreateClientAccountInput
): Promise<ActionResult<AdminBookingClient>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const existing = await findBookingClientByEmail(input.email);
  if (existing) {
    return fail(messages.admin.clientExists(), {
      email: messages.admin.clientExists(),
    });
  }

  let phone = "";
  if (input.phone.trim()) {
    const normalized = normalizePhone(input.phone);
    if (!normalized.ok) {
      return fail(messages.booking.phoneInvalid(), {
        phone: messages.booking.phoneInvalid(),
      });
    }
    phone = normalized.phone;
  }

  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const password = `${randomUUID()}-${randomUUID()}`;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone: phone || undefined,
      },
    });
    if (error || !data.user) {
      const lower = error?.message.toLowerCase() ?? "";
      if (lower.includes("already") || lower.includes("exists")) {
        return fail(messages.admin.clientExists(), {
          email: messages.admin.clientExists(),
        });
      }
      return fail(messages.admin.clientCreateFailure(), {
        email: messages.admin.clientCreateFailure(),
      });
    }

    const userId = data.user.id;
    await getPrisma().profile.upsert({
      where: { id: userId },
      update: {
        email,
        fullName,
        phone: phone || null,
        isActive: true,
      },
      create: {
        id: userId,
        email,
        fullName,
        phone: phone || null,
        role: "user",
        isActive: true,
      },
    });

    await writeAudit({
      actorId,
      action: "user.create",
      entity: "profile",
      entityId: userId,
      meta: { email, fullName, via: "admin_booking" },
    });

    return ok({ id: userId, email, fullName, phone });
  } catch {
    return fail(messages.admin.clientCreateFailure(), {
      email: messages.admin.clientCreateFailure(),
    });
  }
}

export async function createAdminBookingForAdmin(
  actorId: string,
  input: CreateAdminBookingInput
): Promise<ActionResult<AdminBookingCreatedResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const prisma = getPrisma();
  const client = await prisma.profile.findUnique({
    where: { id: input.clientId },
    select: { id: true, email: true, isActive: true },
  });
  if (!client || !client.isActive || !client.email) {
    return fail("Find or create a valid client account first.", {
      clientId: "Find or create a valid client account first.",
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
  const specialRequests = (input.specialRequests ?? "").trim();
  if (specialRequests.length > MAX_SPECIAL_REQUESTS) {
    return fail(messages.booking.specialRequestsLong(), {
      specialRequests: messages.booking.specialRequestsLong(),
    });
  }
  if (input.travellers.length !== input.adults + input.children) {
    return fail(messages.booking.travellersRequired(), {
      travellers: messages.booking.travellersRequired(),
    });
  }
  if (input.adults + input.children > MAX_TRAVELLERS) {
    return fail(messages.booking.checkForm(), {
      travellers: `You can book up to ${MAX_TRAVELLERS} travellers at once.`,
    });
  }

  const cleanedTravellers = input.travellers.map((traveller, index) => {
    const fullName = traveller.fullName.trim();
    const passportNumber = (traveller.passportNumber ?? "").trim();
    const nationality = (traveller.nationality ?? "").trim();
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
          "Enter the traveller's full name.",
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
        [`travellers.${traveller.index}.nationality`]: "Nationality is too long.",
      });
    }
  }
  const adultKinds = cleanedTravellers.filter((t) => t.kind === "ADULT").length;
  const childKinds = cleanedTravellers.length - adultKinds;
  if (adultKinds !== input.adults || childKinds !== input.children) {
    return fail(messages.booking.travellersMismatch(), {
      travellers: messages.booking.travellersMismatch(),
    });
  }

  const travellerCount = input.adults + input.children;
  const today = todayUtc();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const result = await prisma.$transaction(
        async (
          tx
        ): Promise<ActionResult<AdminBookingCreatedResult>> => {
          const trip = await tx.trip.findUnique({
            where: { id: input.tripId },
            select: {
              id: true,
              slug: true,
              status: true,
              country: { select: { isActive: true, slug: true } },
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
            return fail(messages.booking.departureUnavailable(), {
              tripId: messages.booking.departureUnavailable(),
            });
          }

          const departure = await tx.departure.findUnique({
            where: { id: input.departureId },
            select: {
              id: true,
              tripId: true,
              startDate: true,
              status: true,
              priceOverrides: true,
            },
          });
          if (
            !departure ||
            departure.tripId !== trip.id ||
            departure.status !== "OPEN" ||
            new Date(departure.startDate).getTime() <= today
          ) {
            return fail(messages.booking.departureUnavailable(), {
              departureId: messages.booking.departureUnavailable(),
            });
          }

          let total: ReturnType<typeof calculateTotal>;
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
              select: { seatsTotal: true, seatsBooked: true },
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
          const status: AdminBookingStatus = input.markConfirmed
            ? "CONFIRMED"
            : "PENDING";
          const booking = await tx.booking.create({
            data: {
              ref,
              userId: client.id,
              tripId: trip.id,
              departureId: departure.id,
              adults: input.adults,
              children: input.children,
              currency: input.currency,
              pricePerAdult: total.adultPrice,
              pricePerChild: total.childPrice,
              totalAmount: total.total,
              status,
              paymentStatus: "UNPAID",
              contactName,
              contactEmail: client.email ?? "",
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

          if (input.initialPayment) {
            const payment = await tx.payment.create({
              data: {
                bookingId: booking.id,
                currency: input.currency,
                amount: input.initialPayment.amount,
                kind: "PAYMENT",
                method: input.initialPayment.method,
                reference: input.initialPayment.reference || null,
                note: "Initial payment",
                paidAt: new Date(),
                recordedById: actorId,
              },
              select: { id: true },
            });
            const paymentStatus =
              input.initialPayment.amount >= total.total ? "PAID" : "PARTIAL";
            await tx.booking.update({
              where: { id: booking.id },
              data: { paymentStatus },
            });
            await writeAudit(
              {
                actorId,
                action: "payment.record",
                entity: "payment",
                entityId: payment.id,
                meta: {
                  bookingId: booking.id,
                  ref: booking.ref,
                  amount: input.initialPayment.amount,
                  currency: input.currency,
                  method: input.initialPayment.method,
                  initial: true,
                },
              },
              tx
            );
          }

          await writeAudit(
            {
              actorId,
              action: "booking.create",
              entity: "booking",
              entityId: booking.id,
              meta: {
                ref: booking.ref,
                clientId: client.id,
                clientEmail: client.email,
                tripId: trip.id,
                departureId: departure.id,
                status,
                currency: input.currency,
                totalAmount: total.total,
                phoneBooking: true,
                initialPayment: input.initialPayment?.amount ?? null,
              },
            },
            tx
          );

          return ok({
            id: booking.id,
            ref: booking.ref,
            tripId: trip.id,
            tripSlug: trip.slug,
            countrySlug: trip.country.slug,
            departureId: departure.id,
          });
        },
        { timeout: 10000, maxWait: 5000 }
      );

      return result;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        error.message.toLowerCase().includes("ref")
      ) {
        continue;
      }
      return fail(messages.common.genericFailure());
    }
  }

  return fail(messages.common.genericFailure());
}

export async function updateBookingStatusForAdmin(
  actorId: string,
  input: BookingStatusActionInput
): Promise<ActionResult<BookingStatusMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const target: AdminBookingStatus =
    input.action === "confirm"
      ? "CONFIRMED"
      : input.action === "complete"
        ? "COMPLETED"
        : "CANCELLED";

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: input.bookingId },
        select: {
          id: true,
          ref: true,
          status: true,
          adults: true,
          children: true,
          departureId: true,
          departure: { select: { startDate: true } },
          trip: { select: { id: true, slug: true, country: { select: { slug: true } } } },
          payments: { select: { kind: true, amount: true } },
        },
      });
      if (!booking) {
        return fail(messages.admin.bookingFailure("Booking not found"));
      }

      const nextStates = allowedNext(booking.status);
      if (target === "COMPLETED") {
        if (
          !canTransition(booking.status, "COMPLETED", {
            departureDate: booking.departure.startDate,
          })
        ) {
          const reason = nextStates.includes("COMPLETED")
            ? "Bookings can only be completed on or after the departure date"
            : `A ${booking.status.toLowerCase()} booking cannot be marked completed`;
          return fail(messages.admin.bookingFailure(reason));
        }
      } else if (!nextStates.includes(target)) {
        const verb =
          target === "CONFIRMED"
            ? "confirmed"
            : target === "CANCELLED"
              ? "cancelled"
              : "updated";
        return fail(
          messages.admin.bookingFailure(
            `A ${booking.status.toLowerCase()} booking cannot be ${verb}`
          )
        );
      }

      const netPaid = booking.payments.reduce(
        (sum, payment) =>
          payment.kind === "PAYMENT"
            ? sum + payment.amount
            : sum - payment.amount,
        0
      );
      const hadPayments = netPaid > 0;

      if (target === "CANCELLED") {
        const reason = (input.reason ?? "").trim();
        if (reason.length < 2) {
          return fail(messages.admin.bookingFailure("Add a cancellation reason"), {
            reason: "Add a reason for cancelling this booking",
          });
        }
        const updated = await tx.booking.updateMany({
          where: {
            id: booking.id,
            status: { in: ["PENDING", "CONFIRMED"] },
          },
          data: {
            status: "CANCELLED",
            cancelledReason: reason,
            cancelledAt: new Date(),
          },
        });
        if (updated.count === 0) {
          return fail(
            messages.admin.bookingFailure(
              "Booking status changed. Reload and try again"
            )
          );
        }
        const seats = booking.adults + booking.children;
        await tx.$executeRaw`
          update public.departures
          set seats_booked = greatest(0, seats_booked - ${seats}),
              updated_at = now()
          where id = ${booking.departureId}::uuid
        `;
        await writeAudit(
          {
            actorId,
            action: "booking.cancel",
            entity: "booking",
            entityId: booking.id,
            meta: {
              ref: booking.ref,
              reason,
              seatsReleased: seats,
              hadPayments,
            },
          },
          tx
        );
      } else {
        const updated = await tx.booking.updateMany({
          where: { id: booking.id, status: booking.status },
          data: { status: target },
        });
        if (updated.count === 0) {
          return fail(
            messages.admin.bookingFailure(
              "Booking status changed. Reload and try again"
            )
          );
        }
        await writeAudit(
          {
            actorId,
            action: target === "CONFIRMED" ? "booking.confirm" : "booking.complete",
            entity: "booking",
            entityId: booking.id,
            meta: {
              ref: booking.ref,
              from: booking.status,
              to: target,
            },
          },
          tx
        );
      }

      return ok({
        id: booking.id,
        ref: booking.ref,
        tripId: booking.trip.id,
        tripSlug: booking.trip.slug,
        countrySlug: booking.trip.country.slug,
        status: target,
        statusLabel: BOOKING_STATUS_LABELS[target],
        hadPayments,
      });
    });

    return result;
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function moveBookingDepartureForAdmin(
  actorId: string,
  input: MoveBookingDepartureInput
): Promise<ActionResult<BookingMoveResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const today = todayUtc();

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: input.bookingId },
        select: {
          id: true,
          ref: true,
          status: true,
          adults: true,
          children: true,
          currency: true,
          departureId: true,
          pricePerAdult: true,
          pricePerChild: true,
          totalAmount: true,
          tripId: true,
          trip: {
            select: {
              id: true,
              slug: true,
              country: { select: { slug: true } },
              prices: { select: { currency: true, adult: true, child: true } },
            },
          },
          departure: { select: { id: true, startDate: true } },
        },
      });
      if (!booking) {
        return fail(messages.admin.bookingFailure("Booking not found"));
      }
      if (booking.status !== "PENDING" && booking.status !== "CONFIRMED") {
        return fail(
          messages.admin.bookingFailure(
            "Only pending or confirmed bookings can be moved"
          )
        );
      }
      if (booking.departureId === input.departureId) {
        return fail(
          messages.admin.bookingFailure("Choose a different departure"),
          { departureId: "Choose a different departure" }
        );
      }

      const target = await tx.departure.findUnique({
        where: { id: input.departureId },
        select: {
          id: true,
          tripId: true,
          startDate: true,
          status: true,
          seatsTotal: true,
          seatsBooked: true,
          priceOverrides: true,
        },
      });
      if (
        !target ||
        target.tripId !== booking.tripId ||
        target.status !== "OPEN" ||
        new Date(target.startDate).getTime() <= today
      ) {
        return fail(
          messages.admin.bookingFailure("Select a valid open future departure"),
          { departureId: "Select a valid open future departure" }
        );
      }

      const travellerCount = booking.adults + booking.children;
      const seatsLeft = target.seatsTotal - target.seatsBooked;
      if (seatsLeft < travellerCount) {
        const reason = "Not enough seats on that departure";
        return fail(messages.admin.bookingFailure(reason), {
          departureId:
            seatsLeft <= 0 ? "Sold out" : `Only ${seatsLeft} seats left`,
        });
      }

      const seatsUpdated = await tx.$executeRaw`
        update public.departures
        set seats_booked = seats_booked + ${travellerCount},
            updated_at = now()
        where id = ${target.id}::uuid
          and status = 'OPEN'
          and start_date > current_date
          and seats_booked + ${travellerCount} <= seats_total
      `;
      if (seatsUpdated === 0) {
        const fresh = await tx.departure.findUnique({
          where: { id: target.id },
          select: { seatsTotal: true, seatsBooked: true },
        });
        const freshLeft = fresh
          ? Math.max(0, fresh.seatsTotal - fresh.seatsBooked)
          : 0;
        return fail(
          messages.admin.bookingFailure("Not enough seats on that departure"),
          {
            departureId:
              freshLeft <= 0 ? "Sold out" : `Only ${freshLeft} seats left`,
          }
        );
      }

      await tx.$executeRaw`
        update public.departures
        set seats_booked = greatest(0, seats_booked - ${travellerCount}),
            updated_at = now()
        where id = ${booking.departureId}::uuid
      `;

      let nextPricing = {
        pricePerAdult: booking.pricePerAdult,
        pricePerChild: booking.pricePerChild,
        totalAmount: booking.totalAmount,
      };
      if (input.reprice) {
        try {
          const recalculated = calculateTotal({
            adults: booking.adults,
            children: booking.children,
            trip: { prices: booking.trip.prices },
            departure: { priceOverrides: target.priceOverrides },
            currency: booking.currency,
          });
          nextPricing = {
            pricePerAdult: recalculated.adultPrice,
            pricePerChild: recalculated.childPrice,
            totalAmount: recalculated.total,
          };
        } catch {
          return fail(messages.booking.currencyUnavailable(), {
            currency: messages.booking.currencyUnavailable(),
          });
        }
      }

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          departureId: target.id,
          ...nextPricing,
        },
      });

      await writeAudit(
        {
          actorId,
          action: "booking.move_departure",
          entity: "booking",
          entityId: booking.id,
          meta: {
            ref: booking.ref,
            fromDepartureId: booking.departureId,
            toDepartureId: target.id,
            fromDate: booking.departure.startDate.toISOString(),
            toDate: target.startDate.toISOString(),
            reprice: input.reprice,
            previousTotalAmount: booking.totalAmount,
            newTotalAmount: nextPricing.totalAmount,
            previousPricePerAdult: booking.pricePerAdult,
            newPricePerAdult: nextPricing.pricePerAdult,
          },
        },
        tx
      );

      return ok({
        id: booking.id,
        ref: booking.ref,
        tripId: booking.trip.id,
        tripSlug: booking.trip.slug,
        countrySlug: booking.trip.country.slug,
        departureId: target.id,
        departureDate: target.startDate.toISOString(),
      });
    });

    return result;
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function addBookingNoteForAdmin(
  actorId: string,
  input: BookingNoteInput
): Promise<ActionResult<BookingNoteResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: input.bookingId },
        select: {
          id: true,
          ref: true,
          trip: { select: { id: true, slug: true, country: { select: { slug: true } } } },
        },
      });
      if (!booking) {
        return fail(messages.admin.bookingFailure("Booking not found"));
      }
      const note = await tx.bookingNote.create({
        data: {
          bookingId: booking.id,
          authorId: actorId,
          body: input.body,
        },
        select: { id: true },
      });
      await writeAudit(
        {
          actorId,
          action: "booking.note",
          entity: "booking",
          entityId: booking.id,
          meta: {
            ref: booking.ref,
            noteId: note.id,
            preview: input.body.slice(0, 120),
          },
        },
        tx
      );
      return ok({
        id: booking.id,
        ref: booking.ref,
        tripId: booking.trip.id,
        tripSlug: booking.trip.slug,
        countrySlug: booking.trip.country.slug,
        noteId: note.id,
      });
    });
    return result;
  } catch {
    return fail(messages.common.genericFailure());
  }
}
