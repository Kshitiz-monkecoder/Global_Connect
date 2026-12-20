"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useLocaleContext } from "@/components/i18n/LocaleProvider";
import {
  LOCALE_COOKIE,
  localeSwitchPath,
  type Locale,
} from "@/lib/i18n/config";

const OPTIONS: Array<{ locale: Locale; label: string }> = [
  { locale: "en", label: "EN" },
  { locale: "ja", label: "日本語" },
];

function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export default function LanguageSwitcher({
  variant = "light",
  onSelect,
}: {
  variant?: "light" | "dark";
  onSelect?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { locale } = useLocaleContext();
  const [pending, startTransition] = useTransition();

  const search = searchParams.toString();

  const switchTo = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    rememberLocale(nextLocale);
    const target = localeSwitchPath(pathname || "/", nextLocale, search);
    startTransition(() => {
      router.push(target);
      router.refresh();
    });
    onSelect?.();
  };

  const base =
    variant === "dark"
      ? "border-white/20 bg-white/5 text-white/80"
      : "border-line bg-white/70 text-body";
  const active =
    variant === "dark"
      ? "bg-white/15 text-white"
      : "bg-brand-dark text-white";

  return (
    <div
      role="group"
      aria-label="Language"
      aria-busy={pending}
      className={`inline-flex items-center gap-0.5 rounded-full border p-0.5 text-[11px] font-bold ${base}`}
    >
      {OPTIONS.map((option) => (
        <button
          key={option.locale}
          type="button"
          aria-pressed={locale === option.locale}
          onClick={() => switchTo(option.locale)}
          className={`rounded-full px-2.5 py-1 transition-colors ${
            locale === option.locale
              ? active
              : "hover:bg-black/5 dark:hover:bg-white/10"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
