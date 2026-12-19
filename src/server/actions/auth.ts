"use server";

import { z } from "zod";
import { assertUser } from "@/lib/auth/guards";
import { resolvePostLoginDestination } from "@/lib/auth/safeNext";
import { ok, parseInput, type ActionResult } from "@/lib/action";

const nextInputSchema = z.string().max(2048).nullable();

export async function resolvePostLoginPath(
  rawNext: string | null = null
): Promise<ActionResult<string>> {
  const guard = await assertUser();
  if (!guard.ok) return guard;

  const parsed = parseInput(nextInputSchema, rawNext);
  const candidate = parsed.success ? parsed.data : null;
  return ok(resolvePostLoginDestination(guard.data.role, candidate));
}
