"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  departureBulkCreateSchema,
  departureCreateSchema,
  departureStatusSchema,
  departureUpdateSchema,
} from "@/lib/admin/departures";
import {
  bulkCreateDeparturesForAdmin,
  createDepartureForAdmin,
  deleteDepartureForAdmin,
  setDepartureStatusForAdmin,
  updateDepartureForAdmin,
  type DepartureBulkResult,
  type DepartureMutationResult,
} from "@/server/services/departures";

const departureIdSchema = z.string().uuid("Invalid departure id");

function revalidateDeparturePaths(result: {
  tripId: string;
  slug: string;
  countrySlug: string;
}): void {
  revalidatePath("/");
  revalidatePath("/destinations");
  revalidatePath(`/destinations/${result.countrySlug}`);
  revalidatePath("/destinations/[country]", "page");
  revalidatePath("/tours");
  revalidatePath(`/tours/${result.slug}`);
  revalidatePath("/tours/[slug]", "page");
  revalidatePath("/admin/trips");
  revalidatePath(`/admin/trips/${result.tripId}`);
  revalidatePath("/admin/bookings");
  revalidateCatalog();
}

export async function createDeparture(
  rawInput: unknown
): Promise<ActionResult<DepartureMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(departureCreateSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await createDepartureForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateDeparturePaths(result.data);
  return result;
}

export async function bulkCreateDepartures(
  rawInput: unknown
): Promise<ActionResult<DepartureBulkResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(departureBulkCreateSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await bulkCreateDeparturesForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateDeparturePaths(result.data);
  return result;
}

export async function updateDeparture(
  rawInput: unknown
): Promise<ActionResult<DepartureMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(departureUpdateSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await updateDepartureForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateDeparturePaths(result.data);
  return result;
}

export async function setDepartureStatus(
  rawInput: unknown
): Promise<ActionResult<DepartureMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(departureStatusSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await setDepartureStatusForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateDeparturePaths(result.data);
  return result;
}

export async function deleteDeparture(
  rawId: unknown
): Promise<ActionResult<DepartureMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(departureIdSchema, rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await deleteDepartureForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateDeparturePaths(result.data);
  return result;
}
