"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { DISPLAY_CURRENCY_COOKIE, type Currency } from "@/config/currency";
import { fail, ok, parseInput, type ActionResult } from "@/lib/action";

const currencySchema = z.enum(["INR", "JPY"]);

export async function setDisplayCurrency(
  input: string
): Promise<ActionResult<{ currency: Currency }>> {
  const parsed = parseInput(currencySchema, input);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const cookieStore = await cookies();
  cookieStore.set(DISPLAY_CURRENCY_COOKIE, parsed.data, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  return ok({ currency: parsed.data });
}
