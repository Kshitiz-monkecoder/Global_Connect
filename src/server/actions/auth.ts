"use server";

import { z } from "zod";
import type { Currency } from "@/config/currency";
import { assertUser } from "@/lib/auth/guards";
import { resolvePostLoginDestination } from "@/lib/auth/safeNext";
import { ok, parseInput, type ActionResult } from "@/lib/action";

const nextInputSchema = z.string().max(2048).nullable();

export interface PostLoginResult {
  path: string;
  preferredCurrency: Currency | null;
}

export async function resolvePostLoginPath(
  rawNext: string | null = null
): Promise<ActionResult<PostLoginResult>> {
  const guard = await assertUser();
  if (!guard.ok) return guard;

  const parsed = parseInput(nextInputSchema, rawNext);
  const candidate = parsed.success ? parsed.data : null;
  return ok({
    path: resolvePostLoginDestination(guard.data.role, candidate),
    preferredCurrency: guard.data.profile?.preferred_currency ?? null,
  });
}
