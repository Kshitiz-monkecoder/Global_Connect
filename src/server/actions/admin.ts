"use server";

import { z } from "zod";
import { fail, ok, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import {
  emptyAdminSearchResults,
  searchAdminRecords,
} from "@/server/queries/admin";
import type { AdminSearchResults } from "@/types/admin";

const searchQuerySchema = z.string().trim().max(120);

export async function adminSearch(
  rawQuery: unknown
): Promise<ActionResult<AdminSearchResults>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(searchQuerySchema, rawQuery);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  if (!parsed.data) return ok(emptyAdminSearchResults);

  const results = await searchAdminRecords(parsed.data);
  return ok(results);
}
