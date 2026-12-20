"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Spinner from "@/components/ui/Spinner";
import { DASHBOARD_RANGES } from "@/lib/admin/dashboard";
import type { Currency } from "@/config/currency";

export default function DashboardControls({
  range,
  from,
  to,
  currency,
}: {
  range: string;
  from: string;
  to: string;
  currency: Currency;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const apply = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Range
        <select
          value={range}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "custom") {
              apply({ range: "custom", from, to });
            } else {
              apply({ range: value, from: "", to: "" });
            }
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700 focus:border-brand-gold focus:outline-none"
        >
          {DASHBOARD_RANGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {range === "custom" && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            From
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) =>
                apply({ range: "custom", from: event.target.value, to })
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700 focus:border-brand-gold focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) =>
                apply({ range: "custom", from, to: event.target.value })
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700 focus:border-brand-gold focus:outline-none"
            />
          </label>
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Currency
        </span>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 p-1">
          {(["INR", "JPY"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={currency === option}
              onClick={() => apply({ currency: option })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                currency === option
                  ? "bg-brand-dark text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {option === "INR" ? "₹ INR" : "¥ JPY"}
            </button>
          ))}
        </div>
        {pending && (
          <span role="status" className="flex items-center gap-1.5 text-xs text-slate-500">
            <Spinner size={13} />
            Updating…
          </span>
        )}
      </div>
    </div>
  );
}
