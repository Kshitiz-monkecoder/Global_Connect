"use client";

import { CURRENCIES, type Currency } from "@/config/currency";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { useServerAction } from "@/lib/hooks/useServerAction";
import { messages } from "@/lib/messages";
import { setDisplayCurrency } from "@/server/actions/currency";

const OPTIONS: Currency[] = ["INR", "JPY"];

export default function CurrencySwitcher({
  onSelect,
  className = "",
}: {
  onSelect?: () => void;
  className?: string;
}) {
  const currency = useCurrency();
  const { run, pending } = useServerAction(setDisplayCurrency, {
    loading: messages.currency.loading(),
    success: (data) =>
      data.currency === "JPY"
        ? messages.currency.switchedJpy()
        : messages.currency.switchedInr(),
  });

  return (
    <div
      role="group"
      aria-label="Display currency"
      className={`inline-flex items-center rounded-full border border-white/25 bg-white/5 p-0.5 text-xs font-semibold ${className}`}
    >
      {OPTIONS.map((code) => {
        const active = currency === code;
        return (
          <button
            key={code}
            type="button"
            disabled={pending}
            aria-pressed={active}
            onClick={() => {
              if (active || pending) return;
              onSelect?.();
              run(code);
            }}
            className={`rounded-full px-2.5 py-1 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              active
                ? "bg-white text-brand-dark"
                : "text-white/70 hover:text-white"
            }`}
          >
            {CURRENCIES[code].symbol} {code}
          </button>
        );
      })}
    </div>
  );
}
