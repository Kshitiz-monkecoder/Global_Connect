"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  bookingRefLookupSchema,
  recordPaymentSchema,
  recordRefundSchema,
} from "@/lib/admin/payments";
import {
  lookupPaymentBookingForAdmin,
  recordPaymentForAdmin,
  recordRefundForAdmin,
  type PaymentMutationResult,
} from "@/server/services/payments";
import type { AdminPaymentBookingLookup } from "@/types/admin-payments";
import { notifyPaymentById } from "@/server/services/email-outbox";

function revalidatePaymentPaths(result: PaymentMutationResult): void {
  revalidatePath("/admin");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${result.bookingId}`);
  revalidatePath(`/bookings/${result.bookingRef}`);
  revalidatePath("/bookings/[ref]", "page");
  revalidatePath("/account/bookings");
  revalidatePath(`/admin/trips/${result.tripId}`);
  revalidatePath(`/tours/${result.tripSlug}`);
  revalidateCatalog();
}

export async function lookupBookingForPayment(
  rawRef: unknown
): Promise<ActionResult<AdminPaymentBookingLookup>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(bookingRefLookupSchema, rawRef);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  return lookupPaymentBookingForAdmin(parsed.data);
}

export async function recordPayment(
  rawInput: unknown
): Promise<ActionResult<PaymentMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(recordPaymentSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await recordPaymentForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidatePaymentPaths(result.data);
  const paymentId = result.data.id;
  after(async () => {
    await notifyPaymentById(paymentId);
  });
  return result;
}

export async function recordRefund(
  rawInput: unknown
): Promise<ActionResult<PaymentMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(recordRefundSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await recordRefundForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidatePaymentPaths(result.data);
  return result;
}
