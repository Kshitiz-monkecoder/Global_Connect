import "server-only";
import { cookies, headers } from "next/headers";
import {
  DEFAULT_CURRENCY,
  DISPLAY_CURRENCY_COOKIE,
  isCurrency,
  type Currency,
} from "@/config/currency";

/** Visitor display currency: cookie first, then Japanese Accept-Language, else INR. */
export async function getDisplayCurrency(): Promise<Currency> {
  const cookieStore = await cookies();
  const stored = cookieStore.get(DISPLAY_CURRENCY_COOKIE)?.value;
  if (isCurrency(stored)) return stored;

  const headerStore = await headers();
  const acceptLanguage = headerStore.get("accept-language") ?? "";
  if (acceptLanguage.trim().toLowerCase().startsWith("ja")) return "JPY";

  return DEFAULT_CURRENCY;
}
