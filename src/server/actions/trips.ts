"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  bulkSetStatusSchema,
  slugCheckSchema,
  tripEditorSchema,
  tripUpdateSchema,
} from "@/lib/admin/trips";
import {
  archiveTripForAdmin,
  bulkSetStatusForAdmin,
  checkTripSlugForAdmin,
  createTripForAdmin,
  deleteTripForAdmin,
  duplicateTripForAdmin,
  publishTripForAdmin,
  unpublishTripForAdmin,
  updateTripForAdmin,
  type TripBulkResult,
  type TripDeleteResult,
  type TripSaveResult,
  type TripStatusResult,
  type TripUpdateResult,
} from "@/server/services/trips";

const tripIdSchema = z.string().uuid("Invalid trip id");

function revalidateTripPaths(options: {
  slugs?: string[];
  countrySlugs?: string[];
  adminIds?: string[];
}): void {
  revalidatePath("/");
  revalidatePath("/destinations");
  revalidatePath("/destinations/[country]", "page");
  revalidatePath("/tours");
  revalidatePath("/tours/[slug]", "page");
  revalidatePath("/admin/trips");

  const countrySlugs = new Set(
    (options.countrySlugs ?? []).filter((slug) => Boolean(slug))
  );
  for (const slug of countrySlugs) {
    revalidatePath(`/destinations/${slug}`);
  }

  const slugs = new Set((options.slugs ?? []).filter((slug) => Boolean(slug)));
  for (const slug of slugs) {
    revalidatePath(`/tours/${slug}`);
  }

  for (const id of options.adminIds ?? []) {
    revalidatePath(`/admin/trips/${id}`);
  }

  revalidateCatalog();
}

export async function createTrip(
  rawInput: unknown
): Promise<ActionResult<TripSaveResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(tripEditorSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await createTripForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateTripPaths({
    slugs: [result.data.slug],
    countrySlugs: [result.data.countrySlug],
    adminIds: [result.data.id],
  });
  return result;
}

export async function updateTrip(
  rawInput: unknown
): Promise<ActionResult<TripUpdateResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(tripUpdateSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await updateTripForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateTripPaths({
    slugs: [result.data.previousSlug, result.data.slug],
    countrySlugs: [result.data.countrySlug],
    adminIds: [result.data.id],
  });
  return result;
}

export async function publishTrip(
  rawId: unknown
): Promise<ActionResult<TripStatusResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(tripIdSchema, rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await publishTripForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateTripPaths({
    slugs: [result.data.slug],
    countrySlugs: [result.data.countrySlug],
    adminIds: [result.data.id],
  });
  return result;
}

export async function unpublishTrip(
  rawId: unknown
): Promise<ActionResult<TripStatusResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(tripIdSchema, rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await unpublishTripForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateTripPaths({
    slugs: [result.data.slug],
    countrySlugs: [result.data.countrySlug],
    adminIds: [result.data.id],
  });
  return result;
}

export async function archiveTrip(
  rawId: unknown
): Promise<ActionResult<TripStatusResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(tripIdSchema, rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await archiveTripForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateTripPaths({
    slugs: [result.data.slug],
    countrySlugs: [result.data.countrySlug],
    adminIds: [result.data.id],
  });
  return result;
}

export async function duplicateTrip(
  rawId: unknown
): Promise<ActionResult<TripSaveResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(tripIdSchema, rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await duplicateTripForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/admin/trips");
  revalidatePath(`/admin/trips/${result.data.id}`);
  return result;
}

export async function deleteTrip(
  rawId: unknown
): Promise<ActionResult<TripDeleteResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(tripIdSchema, rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await deleteTripForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateTripPaths({
    slugs: [result.data.slug],
    countrySlugs: [result.data.countrySlug],
    adminIds: [result.data.id],
  });
  return result;
}

export async function bulkSetStatus(
  rawInput: unknown
): Promise<ActionResult<TripBulkResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(bulkSetStatusSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await bulkSetStatusForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateTripPaths({
    slugs: result.data.slugs,
    countrySlugs: result.data.countrySlugs,
  });
  return result;
}

export async function checkSlug(
  rawInput: unknown
): Promise<ActionResult<{ available: boolean }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(slugCheckSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await checkTripSlugForAdmin(parsed.data);
  if (!result.ok) return result;

  return result;
}
