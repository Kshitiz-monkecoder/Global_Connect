"use client";

import { useEffect, useState } from "react";
import { TourDetail, TourPackage } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Calendar = getIcon("Calendar");
const ChevronDown = getIcon("ChevronDown");
const Download = getIcon("Download");

type Countdown = { hours: string; minutes: string; seconds: string };

const pad = (value: number) => String(value).padStart(2, "0");

export default function TourBookingCard({
  detail,
  pkg,
}: {
  detail: TourDetail;
  pkg: TourPackage;
}) {
  const [time, setTime] = useState<Countdown>(detail.offerCountdown);

  useEffect(() => {
    const id = setInterval(() => {
      setTime((current) => {
        let hours = Number(current.hours);
        let minutes = Number(current.minutes);
        let seconds = Number(current.seconds);

        seconds -= 1;
        if (seconds < 0) {
          seconds = 59;
          minutes -= 1;
        }
        if (minutes < 0) {
          minutes = 59;
          hours -= 1;
        }
        if (hours < 0) {
          hours = 23;
          minutes = 59;
          seconds = 59;
        }

        return {
          hours: pad(hours),
          minutes: pad(minutes),
          seconds: pad(seconds),
        };
      });
    }, 1000);

    return () => clearInterval(id);
  }, []);

  const units: { key: keyof Countdown; label: string }[] = [
    { key: "hours", label: "HRS" },
    { key: "minutes", label: "MINS" },
    { key: "seconds", label: "SECS" },
  ];

  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-tours-purple-soft px-4 py-3">
        <span className="text-sm font-bold text-tours-purple">
          {detail.offerLabel}
        </span>
        <span className="flex items-start gap-1.5">
          {units.map((unit, index) => (
            <span key={unit.key} className="flex items-start gap-1.5">
              <span className="flex flex-col items-center">
                <span className="text-base font-bold leading-none text-tours-purple">
                  {time[unit.key]}
                </span>
                <span className="mt-1 text-[8px] font-semibold tracking-wide text-tours-purple/80">
                  {unit.label}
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

      <div className="mt-4">
        <h3 className="font-display text-lg font-bold text-ink">{pkg.title}</h3>
        <p className="mt-0.5 text-sm text-body">{pkg.duration}</p>
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-display text-2xl font-extrabold text-tours-purple">
            &#8377; {pkg.price}/-
          </span>
          <span className="text-sm text-body line-through">
            &#8377; {pkg.originalPrice}
          </span>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-600">
            {pkg.discountPercent}% OFF
          </span>
        </div>
        <p className="mt-1 text-xs text-body">{detail.perPersonLabel}</p>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <label className="block">
          <span className="text-sm font-semibold text-ink">
            Select Travel Date
          </span>
          <span className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-line px-3.5 py-2.5">
            <input
              type="text"
              readOnly
              value={detail.travelDates}
              aria-label="Select Travel Date"
              className="w-full bg-transparent text-sm text-ink focus:outline-none"
            />
            <Calendar size={16} className="shrink-0 text-body" />
          </span>
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-ink">Travelers</span>
          <span className="relative mt-1.5 block">
            <select
              aria-label="Travelers"
              defaultValue={detail.travelers}
              className="w-full appearance-none rounded-xl border border-line bg-white py-2.5 pl-3.5 pr-10 text-sm text-ink focus:outline-none"
            >
              <option>{detail.travelers}</option>
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-body"
            />
          </span>
        </label>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        <button
          type="button"
          className="w-full rounded-xl bg-gradient-to-r from-tours-purple to-[#b23fc0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
        >
          Check Availability
        </button>
        <button
          type="button"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-cream"
        >
          <Download size={16} className="text-tours-purple" />
          Download Brochure
        </button>
      </div>
    </div>
  );
}
