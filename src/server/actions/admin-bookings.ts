"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  bookingNoteSchema,
  bookingStatusActionSchema,
  clientEmailSchema,
  createAdminBookingSchema,
  createClientAccountSchema,
  moveBookingDepartureSchema,
} from "@/lib/admin/bookings";
import {
  addBookingNoteForAdmin,
  createAdminBookingForAdmin,
  createClientAccountForAdmin,
  findClientByEmailForAdmin,
  moveBookingDepartureForAdmin,
  updateBookingStatusForAdmin,
  type AdminBookingCreatedResult,
  type BookingMoveResult,
  type BookingNoteResult,
  type BookingStatusMutationResult,
} from "@/server/services/admin-bookings";
import type { AdminBookingClient } from "@/types/admin-bookings";
import { notifyBookingById } from "@/server/services/email-outbox";

function revalidateBookingPaths(result: {
  id?: string;
  ref: string;
  tripId?: string;
  tripSlug: string;
  countrySlug: string;
}): void {
  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  if (result.id) revalidatePath(`/admin/bookings/${result.id}`);
  revalidatePath("/admin/payments");
  revalidatePath(`/bookings/${result.ref}`);
  revalidatePath("/bookings/[ref]", "page");
  revalidatePath("/account/bookings");
  revalidatePath("/tours");
  revalidatePath(`/tours/${result.tripSlug}`);
  revalidatePath("/tours/[slug]", "page");
  revalidatePath(`/destinations/${result.countrySlug}`);
  revalidatePath("/destinations/[country]", "page");
  if (result.tripId) revalidatePath(`/admin/trips/${result.tripId}`);
  revalidateCatalog();
}

export async function findClientByEmail(
  rawEmail: unknown
): Promise<
  ActionResult<{ found: boolean; client: AdminBookingClient | null }>
> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(clientEmailSchema, rawEmail);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  return findClientByEmailForAdmin(parsed.data);
}

export async function createClientAccount(
  rawInput: unknown
): Promise<ActionResult<AdminBookingClient>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(createClientAccountSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await createClientAccountForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/admin/users");
  return result;
}

export async function createAdminBooking(
  rawInput: unknown
): Promise<ActionResult<AdminBookingCreatedResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(createAdminBookingSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await createAdminBookingForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateBookingPaths(result.data);
  const bookingId = result.data.id;
  after(async () => {
    await notifyBookingById(bookingId);
  });
  return result;
}

export async function updateBookingStatus(
  rawInput: unknown
): Promise<ActionResult<BookingStatusMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(bookingStatusActionSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await updateBookingStatusForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateBookingPaths(result.data);
  const bookingId = result.data.id;
  after(async () => {
    await notifyBookingById(bookingId);
  });
  return result;
}

export async function moveBookingDeparture(
  rawInput: unknown
): Promise<ActionResult<BookingMoveResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(moveBookingDepartureSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await moveBookingDepartureForAdmin(
    guard.data.id,
    parsed.data
  );
  if (!result.ok) return result;

  revalidateBookingPaths(result.data);
  return result;
}

export async function addBookingNote(
  rawInput: unknown
): Promise<ActionResult<BookingNoteResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(bookingNoteSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await addBookingNoteForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${result.data.id}`);
  return result;
}
