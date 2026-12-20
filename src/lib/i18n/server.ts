import "server-only";
import { headers } from "next/headers";
import en from "@/messages/en.json";
import ja from "@/messages/ja.json";
import { normalizeLocale, type Locale } from "./config";

export type Dictionary = typeof en;

export function dictionaryFor(locale: Locale): Dictionary {
  return locale === "ja" ? (ja as Dictionary) : en;
}

export async function getLocale(): Promise<Locale> {
  try {
    const store = await headers();
    return normalizeLocale(store.get("x-locale") ?? "en");
  } catch {
    return "en";
  }
}

export async function getI18n(): Promise<{
  locale: Locale;
  t: Dictionary;
}> {
  const locale = await getLocale();
  return { locale, t: dictionaryFor(locale) };
}
