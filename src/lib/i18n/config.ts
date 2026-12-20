export const LOCALES = ["en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "gc_locale";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ja";
}

export function normalizeLocale(value: unknown): Locale {
  if (typeof value !== "string") return DEFAULT_LOCALE;
  const lower = value.toLowerCase();
  if (lower.startsWith("ja")) return "ja";
  if (lower.startsWith("en")) return "en";
  return DEFAULT_LOCALE;
}

/** Splits a browser pathname into its locale and the internal app path. */
export function parseLocalePath(pathname: string): {
  locale: Locale;
  pathname: string;
  hasLocalePrefix: boolean;
} {
  if (pathname === "/ja") {
    return { locale: "ja", pathname: "/", hasLocalePrefix: true };
  }
  if (pathname.startsWith("/ja/")) {
    return {
      locale: "ja",
      pathname: pathname.slice(3) || "/",
      hasLocalePrefix: true,
    };
  }
  return { locale: "en", pathname: pathname || "/", hasLocalePrefix: false };
}

export function localizedPath(locale: Locale, path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const { pathname: internal } = parseLocalePath(path);
  if (locale === "en") return internal;
  return internal === "/" ? "/ja" : `/ja${internal}`;
}

export function localeSwitchPath(
  currentPathname: string,
  nextLocale: Locale,
  search = ""
): string {
  const { pathname: internal } = parseLocalePath(currentPathname || "/");
  const target = localizedPath(nextLocale, internal);
  return search ? `${target}?${search}` : target;
}
