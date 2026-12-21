"use server";

import { revalidatePath } from "next/cache";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  countryActiveSchema,
  countryUpdateSchema,
} from "@/lib/admin/destinations";
import {
  setCountryActiveForAdmin,
  updateCountryForAdmin,
  type CountryMutationResult,
} from "@/server/services/destinations";

function revalidateCountryPaths(slug: string): void {
  revalidatePath("/");
  revalidatePath("/destinations");
  revalidatePath(`/destinations/${slug}`);
  revalidatePath("/destinations/[slug]", "page");
  revalidatePath("/tours");
  revalidatePath("/tours/[slug]", "page");
  revalidatePath("/admin/destinations");
  revalidatePath(`/admin/destinations/${slug}`);
  revalidateCatalog();
}

export async function updateCountry(
  rawInput: unknown
): Promise<ActionResult<CountryMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(countryUpdateSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await updateCountryForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateCountryPaths(result.data.slug);
  return result;
}

export async function setCountryActive(
  rawInput: unknown
): Promise<ActionResult<CountryMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(countryActiveSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await setCountryActiveForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidateCountryPaths(result.data.slug);
  return result;
}
