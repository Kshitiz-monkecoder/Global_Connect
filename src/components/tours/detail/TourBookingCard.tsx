"use client";

import { useEffect, useState } from "react";
import Price from "@/components/currency/Price";
import SwitchCurrencyLink from "@/components/currency/SwitchCurrencyLink";
import type { TourDetail } from "@/types/travel";
import { formatDate, formatDuration } from "@/lib/format";
import { getIcon } from "@/lib/icons";

const Calendar = getIcon("Calendar");

const pad = (value: number) => String(value).padStart(2, "0");

function formatCountdown(targetMs: number, now: number) {
  const remaining = Math.max(0, targetMs - now);
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days: String(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

export default function TourBookingCard({ detail }: { detail: TourDetail }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = detail.offerEndsAt
    ? new Date(detail.offerEndsAt).getTime()
    : null;
  const showOffer =
    targetMs !== null && Number.isFinite(targetMs) && targetMs > now;

  const price = detail.price;
  const original =
    price && price.original !== null && price.original > price.adult
      ? price.original
      : null;
  const discountPercent =
    price && original !== null
      ? Math.round(((original - price.adult) / original) * 100)
      : 0;

  const countdown = targetMs !== null ? formatCountdown(targetMs, now) : null;
  const units =
    countdown && Number(countdown.days) > 0
      ? ([
          ["days", "DAYS"],
          ["hours", "HRS"],
          ["minutes", "MINS"],
          ["seconds", "SECS"],
        ] as const)
      : ([
          ["hours", "HRS"],
          ["minutes", "MINS"],
          ["seconds", "SECS"],
        ] as const);

  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      {showOffer && countdown && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-tours-purple-soft px-4 py-3">
          <span className="text-sm font-bold text-tours-purple">
            Offer ends in
          </span>
          <span className="flex items-start gap-1.5">
            {units.map(([key, label], index) => (
              <span key={key} className="flex items-start gap-1.5">
                <span className="flex flex-col items-center">
                  <span className="text-base font-bold leading-none text-tours-purple">
                    {countdown[key]}
                  </span>
                  <span className="mt-1 text-[8px] font-semibold tracking-wide text-tours-purple/80">
                    {label}
                  </span>
                </span>
                {index < units.length - 1 && (
                  <span className="text-base font-bold leading-none text-tours-purple/70">
                    :
                  </span>
                )}
              </span>
            ))}
          </span>
        </div>
      )}

      <div className={showOffer ? "mt-4" : ""}>
        <h3 className="font-display text-lg font-bold text-ink">
          {detail.heroTitle}
        </h3>
        <p className="mt-0.5 text-sm text-body">
          {formatDuration(detail.nights, detail.days)}
        </p>
      </div>

      {price ? (
        <div className="mt-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <Price
              amount={price.adult}
              currency={price.currency}
              className="font-display text-2xl font-extrabold text-tours-purple"
            />
            <span className="text-sm text-body">/ adult</span>
            {original !== null && (
              <Price
                amount={original}
                currency={price.currency}
                className="text-sm text-body line-through"
              />
            )}
            {discountPercent > 0 && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-600">
                {discountPercent}% OFF
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-body">
            Child{" "}
            <Price amount={price.child} currency={price.currency} />
          </p>
          <SwitchCurrencyLink className="mt-1" />
        </div>
      ) : (
        <p className="mt-3 text-sm text-body">Price not set for this currency.</p>
      )}

      <div className="mt-4">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Calendar size={15} className="text-tours-purple" />
          Departures
        </h4>
        {detail.departures.length === 0 ? (
          <p className="mt-2 text-xs text-body">No departures open right now.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {detail.departures.map((departure) => (
              <li
                key={departure.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm"
              >
                <span className="font-medium text-ink">
                  {formatDate(departure.startDate)}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    departure.seatsLeft === 0
                      ? "text-red-500"
                      : departure.seatsLeft <= 5
                        ? "text-amber-600"
                        : "text-body"
                  }`}
                >
                  {departure.seatsLeft === 0
                    ? "Sold out"
                    : `${departure.seatsLeft} seats left`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4">
        <button
          type="button"
          disabled
          className="w-full cursor-not-allowed rounded-xl bg-gradient-to-r from-tours-purple to-[#b23fc0] px-4 py-3 text-sm font-semibold text-white opacity-60 shadow-sm"
        >
          Booking opens soon
        </button>
      </div>
    </div>
  );
}
