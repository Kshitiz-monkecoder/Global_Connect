import "server-only";
import { cookies, headers } from "next/headers";
import {
  DISPLAY_CURRENCY_COOKIE,
  isCurrency,
  type Currency,
} from "@/config/currency";
import { getSiteSettings } from "@/server/queries/site-settings";

/** Visitor display currency: cookie first, then Japanese Accept-Language, else site default. */
export async function getDisplayCurrency(): Promise<Currency> {
  const cookieStore = await cookies();
  const stored = cookieStore.get(DISPLAY_CURRENCY_COOKIE)?.value;
  if (isCurrency(stored)) return stored;

  const headerStore = await headers();
  const acceptLanguage = headerStore.get("accept-language") ?? "";
  if (acceptLanguage.trim().toLowerCase().startsWith("ja")) return "JPY";

  const settings = await getSiteSettings();
  return settings.currency.defaultCurrency;
}
