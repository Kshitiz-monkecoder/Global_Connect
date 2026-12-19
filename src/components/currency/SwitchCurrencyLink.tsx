"use client";

import { CURRENCIES } from "@/config/currency";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { useServerAction } from "@/lib/hooks/useServerAction";
import { messages } from "@/lib/messages";
import { setDisplayCurrency } from "@/server/actions/currency";

export default function SwitchCurrencyLink({
  className = "",
}: {
  className?: string;
}) {
  const currency = useCurrency();
  const target = currency === "INR" ? "JPY" : "INR";
  const { run, pending } = useServerAction(setDisplayCurrency, {
    loading: messages.currency.loading(),
    success: (data) =>
      data.currency === "JPY"
        ? messages.currency.switchedJpy()
        : messages.currency.switchedInr(),
  });

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => run(target)}
      className={`text-xs font-semibold text-tours-purple underline-offset-2 transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      Switch to {CURRENCIES[target].symbol} {target}
    </button>
  );
}
