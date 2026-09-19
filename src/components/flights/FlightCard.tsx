"use client";

import { useState } from "react";
import { FlightOffer } from "@/types/flights";
import { flightAirlines } from "@/data/flights";
import { formatDuration, formatPrice, stopsLabel } from "@/lib/flights/format";
import { getIcon } from "@/lib/icons";

const Heart = getIcon("Heart");
const ChevronDown = getIcon("ChevronDown");
const Plane = getIcon("Plane");
const Clock = getIcon("Clock");
const Check = getIcon("Check");

export type FlightBadgeTone = "best" | "quickest" | "cheapest";

const BADGE_STYLES: Record<FlightBadgeTone, string> = {
  best: "bg-emerald-50 text-emerald-700",
  quickest: "bg-flights-blue-soft text-flights-blue",
  cheapest: "bg-amber-50 text-amber-700",
};

const airlineIndex = new Map(flightAirlines.map((a) => [a.code, a]));

export default function FlightCard({
  offer,
  badge,
  selected,
  onSelect,
}: {
  offer: FlightOffer;
  badge?: { label: string; tone: FlightBadgeTone };
  selected: boolean;
  onSelect: (offer: FlightOffer) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);

  const accent = airlineIndex.get(offer.airlineCode)?.accent ?? "#334155";

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors ${
        selected ? "border-flights-blue" : "border-line"
      }`}
    >
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="min-h-[24px]">
            {badge && (
              <span
                className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                  BADGE_STYLES[badge.tone]
                }`}
              >
                {badge.label}
              </span>
            )}
          </span>

          <button
            type="button"
            aria-label={saved ? "Remove from saved" : "Save this flight"}
            onClick={() => setSaved((value) => !value)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-body transition-colors hover:bg-cream"
          >
            <Heart
              size={15}
              className={saved ? "fill-flights-violet text-flights-violet" : ""}
            />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-[112px_92px_minmax(0,1fr)_92px_150px] md:items-center md:gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              {offer.airlineCode}
            </span>
            <span className="min-w-0 text-sm font-semibold leading-snug text-ink">
              {offer.airlineName}
            </span>
          </div>

          <Endpoint
            time={offer.departure.time}
            code={offer.departure.code}
            airport={offer.departure.airport}
            terminal={offer.departure.terminal}
          />

          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink md:justify-center">
              <Clock size={13} className="shrink-0 text-body" />
              {formatDuration(offer.durationMinutes)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="h-px flex-1 bg-line" />
              <Plane size={12} className="shrink-0 text-flights-blue" />
              <span className="h-px flex-1 bg-line" />
            </div>
            <p className="mt-1.5 truncate text-center text-[11px] font-medium text-body">
              {stopsLabel(offer.stops)}
              {offer.stopAirports.length > 0 &&
                ` \u00b7 ${offer.stopAirports.join(", ")}`}
            </p>
          </div>

          <Endpoint
            time={offer.arrival.time}
            code={offer.arrival.code}
            airport={offer.arrival.airport}
            terminal={offer.arrival.terminal}
            align="right"
          />

          <div className="flex items-center justify-between gap-4 border-t border-line pt-3 md:flex-col md:items-stretch md:border-t-0 md:pt-0 md:text-right">
            <div>
              <p className="text-lg font-bold text-ink">
                {formatPrice(offer.price, offer.currency)}
              </p>
              <p className="text-[11px] text-body">Per Adult</p>
            </div>

            <div className="flex items-center gap-2 md:flex-col-reverse md:items-stretch md:gap-1.5">
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
                className="flex items-center gap-1 text-xs font-semibold text-flights-blue transition-colors hover:text-flights-blue-dark md:justify-center"
              >
                {expanded ? "Hide Details" : "View Details"}
                <ChevronDown
                  size={13}
                  className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                />
              </button>
              <button
                type="button"
                onClick={() => onSelect(offer)}
                className={`shrink-0 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors ${
                  selected
                    ? "bg-flights-violet-dark"
                    : "bg-flights-violet hover:bg-flights-violet-dark"
                }`}
              >
                {selected ? "Selected" : "Select"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-line bg-cream/60 px-4 py-4">
          <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
            <Detail
              label="Route"
              value={`${offer.departure.code} \u2192 ${offer.arrival.code}`}
            />
            <Detail
              label="Stops"
              value={
                offer.stopAirports.length > 0
                  ? offer.stopAirports.join(" \u2192 ")
                  : "Direct flight"
              }
            />
            <Detail label="Duration" value={formatDuration(offer.durationMinutes)} />
            <Detail
              label="Seats left"
              value={offer.seatsLeft ? `${offer.seatsLeft} seats` : "Available"}
            />
          </dl>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {["Cabin bag 7kg", "Check-in 20kg", "Meals included"].map((item) => (
              <li
                key={item}
                className="flex items-center gap-1.5 text-[11px] text-body"
              >
                <Check size={12} className="text-emerald-600" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

function Endpoint({
  time,
  code,
  airport,
  terminal,
  align = "left",
}: {
  time: string;
  code: string;
  airport: string;
  terminal?: string;
  align?: "left" | "right";
}) {
  return (
    <div className={align === "right" ? "md:text-right" : ""}>
      <p className="text-lg font-bold text-ink">{time}</p>
      <p className="text-xs font-semibold text-ink">{code}</p>
      <p className="mt-0.5 text-[11px] leading-snug text-body">{airport}</p>
      {terminal && (
        <p className="text-[11px] leading-snug text-body">Terminal {terminal}</p>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-body">{label}</dt>
      <dd className="mt-0.5 font-semibold text-ink">{value}</dd>
    </div>
  );
}
