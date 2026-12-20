import "server-only";
import { Prisma } from "@prisma/client";
import { fail, ok, type ActionResult } from "@/lib/action";
import type {
  RecordPaymentInput,
  RecordRefundInput,
} from "@/lib/admin/payments";
import type { Currency } from "@/config/currency";
import { isDatabaseConfigured } from "@/lib/env";
import { formatMoney } from "@/lib/format";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/server/audit";
import {
  balanceDue,
  computeNetPaid,
  derivePaymentStatus,
} from "@/server/domain/payments";
import { getPaymentBookingLookupByRef } from "@/server/queries/admin-payments";
import type {
  AdminBookingStatus,
  AdminPaymentStatus,
} from "@/types/admin-bookings";
import type { AdminPaymentBookingLookup } from "@/types/admin-payments";

interface LockedBookingRow {
  id: string;
  ref: string;
  currency: Currency;
  totalAmount: number;
  status: AdminBookingStatus;
  paymentStatus: AdminPaymentStatus;
  tripId: string;
  tripSlug: string;
  countrySlug: string;
}

export interface PaymentMutationResult {
  id: string;
  bookingId: string;
  bookingRef: string;
  tripId: string;
  tripSlug: string;
  countrySlug: string;
  amount: number;
  currency: Currency;
  paymentStatus: AdminPaymentStatus;
  netPaid: number;
  balanceDue: number;
  paidAt: string;
}

async function loadLockedBooking(
  tx: Prisma.TransactionClient,
  bookingId: string
): Promise<LockedBookingRow | null> {
  const rows = await tx.$queryRaw<LockedBookingRow[]>`
    select b.id,
           b.ref,
           b.currency::text as currency,
           b.total_amount as "totalAmount",
           b.status::text as status,
           b.payment_status::text as "paymentStatus",
           b.trip_id as "tripId",
           t.slug as "tripSlug",
           c.slug as "countrySlug"
    from public.bookings b
    join public.trips t on t.id = b.trip_id
    join public.countries c on c.id = t.country_id
    where b.id = ${bookingId}::uuid
    for update of b
  `;
  return rows[0] ?? null;
}

function parsePaidAt(value: string): Date | null {
  if (!value.trim()) return new Date();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function lookupPaymentBookingForAdmin(
  ref: string
): Promise<ActionResult<AdminPaymentBookingLookup>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());
  const booking = await getPaymentBookingLookupByRef(ref);
  if (!booking) return fail(messages.admin.paymentBookingNotFound());
  return ok(booking);
}

export async function recordPaymentForAdmin(
  actorId: string,
  input: RecordPaymentInput
): Promise<ActionResult<PaymentMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const paidAt = parsePaidAt(input.paidAt);
  if (!paidAt) {
    return fail("Enter a valid payment date", {
      paidAt: "Enter a valid payment date",
    });
  }
  if (paidAt.getTime() > Date.now()) {
    return fail(messages.admin.paymentFuture(), {
      paidAt: messages.admin.paymentFuture(),
    });
  }

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const booking = await loadLockedBooking(tx, input.bookingId);
      if (!booking) {
        return fail(messages.admin.paymentBookingNotFound());
      }
      if (input.currency && input.currency !== booking.currency) {
        return fail(messages.admin.paymentCurrencyMismatch(), {
          currency: messages.admin.paymentCurrencyMismatch(),
        });
      }

      const existing = await tx.payment.findMany({
        where: { bookingId: booking.id },
        select: { kind: true, amount: true },
      });

      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          currency: booking.currency,
          amount: input.amount,
          kind: "PAYMENT",
          method: input.method,
          reference: input.reference || null,
          note: input.note || null,
          paidAt,
          recordedById: actorId,
        },
        select: { id: true, paidAt: true },
      });

      const entries = [...existing, { kind: "PAYMENT" as const, amount: input.amount }];
      const paymentStatus = derivePaymentStatus(booking.totalAmount, entries);
      const netPaid = computeNetPaid(entries);
      const remaining = balanceDue(booking.totalAmount, entries);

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
            amount: input.amount,
            currency: booking.currency,
            method: input.method,
            reference: input.reference || null,
            note: input.note || null,
            paymentStatus,
          },
        },
        tx
      );

      return ok({
        id: payment.id,
        bookingId: booking.id,
        bookingRef: booking.ref,
        tripId: booking.tripId,
        tripSlug: booking.tripSlug,
        countrySlug: booking.countrySlug,
        amount: input.amount,
        currency: booking.currency,
        paymentStatus,
        netPaid,
        balanceDue: remaining,
        paidAt: payment.paidAt.toISOString(),
      });
    });
    return result;
  } catch {
    return fail(messages.admin.paymentFailure());
  }
}

export async function recordRefundForAdmin(
  actorId: string,
  input: RecordRefundInput
): Promise<ActionResult<PaymentMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const reason = input.reason.trim();
  if (reason.length < 2) {
    return fail(messages.admin.paymentReasonRequired(), {
      reason: messages.admin.paymentReasonRequired(),
    });
  }

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const booking = await loadLockedBooking(tx, input.bookingId);
      if (!booking) {
        return fail(messages.admin.paymentBookingNotFound());
      }

      const existing = await tx.payment.findMany({
        where: { bookingId: booking.id },
        select: { kind: true, amount: true },
      });
      const netPaid = computeNetPaid(existing);
      if (netPaid <= 0) {
        return fail(messages.admin.paymentRefundExceeds(
          formatMoney(0, booking.currency)
        ));
      }
      if (input.amount > netPaid) {
        const message = messages.admin.paymentRefundExceeds(
          formatMoney(netPaid, booking.currency)
        );
        return fail(message, { amount: message });
      }

      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          currency: booking.currency,
          amount: input.amount,
          kind: "REFUND",
          method: input.method ?? "BANK_TRANSFER",
          reference: input.reference?.trim() || null,
          note: reason,
          paidAt: new Date(),
          recordedById: actorId,
        },
        select: { id: true, paidAt: true },
      });

      const entries = [...existing, { kind: "REFUND" as const, amount: input.amount }];
      const paymentStatus = derivePaymentStatus(booking.totalAmount, entries);
      const nextNet = computeNetPaid(entries);
      const remaining = balanceDue(booking.totalAmount, entries);

      await tx.booking.update({
        where: { id: booking.id },
        data: { paymentStatus },
      });

      await writeAudit(
        {
          actorId,
          action: "payment.refund",
          entity: "payment",
          entityId: payment.id,
          meta: {
            bookingId: booking.id,
            ref: booking.ref,
            amount: input.amount,
            currency: booking.currency,
            reason,
            method: input.method ?? "BANK_TRANSFER",
            reference: input.reference?.trim() || null,
            paymentStatus,
          },
        },
        tx
      );

      return ok({
        id: payment.id,
        bookingId: booking.id,
        bookingRef: booking.ref,
        tripId: booking.tripId,
        tripSlug: booking.tripSlug,
        countrySlug: booking.countrySlug,
        amount: input.amount,
        currency: booking.currency,
        paymentStatus,
        netPaid: nextNet,
        balanceDue: remaining,
        paidAt: payment.paidAt.toISOString(),
      });
    });
    return result;
  } catch {
    return fail(messages.admin.paymentRefundFailure());
  }
}
