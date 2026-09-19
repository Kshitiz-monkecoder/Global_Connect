"use client";

import { FlightOffer, FlightQuery } from "@/types/flights";
import { flightPromo, flightWhyBookPoints } from "@/data/flights";
import { airportCity } from "@/lib/flights/airports";
import { formatDateLabel, formatPrice } from "@/lib/flights/format";
import { cabinLabel, travellerSummary } from "@/lib/flights/query";
import { getIcon } from "@/lib/icons";

const Percent = getIcon("Percent");
const Pencil = getIcon("Pencil");

function savingsFor(offers: FlightOffer[]): number {
  if (offers.length === 0) return 0;
  const cheapest = Math.min(...offers.map((offer) => offer.price));
  return Math.floor((cheapest * 0.1) / 50) * 50;
}

export default function FlightSidebar({
  query,
  offers,
  currency,
  onModify,
}: {
  query: FlightQuery;
  offers: FlightOffer[];
  currency: string;
  onModify: () => void;
}) {
  const outboundDate = formatDateLabel(query.departureDate);
  const returnDate = query.returnDate ? formatDateLabel(query.returnDate) : null;
  const savings = savingsFor(offers);
  const meta = `${travellerSummary(query)} · ${cabinLabel(query)}`;

  return (
    <aside className="flex flex-col gap-4">
      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
        <h3 className="font-display text-base font-bold text-ink">
          Trip Summary
        </h3>
        <div className="mt-3 flex flex-col gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              {airportCity(query.origin)} ({query.origin})
              <span aria-hidden="true" className="text-flights-blue">
                &rarr;
              </span>
              {airportCity(query.destination)} ({query.destination})
            </p>
            <p className="mt-0.5 text-xs text-body">
              {outboundDate.date} · {meta}
            </p>
          </div>

          {returnDate && (
            <div className="border-t border-line pt-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                {airportCity(query.destination)} ({query.destination})
                <span aria-hidden="true" className="text-flights-blue">
                  &rarr;
                </span>
                {airportCity(query.origin)} ({query.origin})
              </p>
              <p className="mt-0.5 text-xs text-body">
                {returnDate.date} · {meta}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onModify}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-flights-blue/30 px-4 py-2.5 text-sm font-semibold text-flights-blue transition-colors hover:bg-flights-blue-soft"
        >
          <Pencil size={14} />
          Modify Search
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-flights-violet to-flights-blue p-5 text-white shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/75">
          {flightPromo.title}
        </p>
        <p className="mt-2 font-display text-xl font-bold leading-snug">
          {flightPromo.subtitle}
        </p>
        <p className="mt-1.5 text-xs text-white/80">{flightPromo.note}</p>
      </div>

      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
        <h3 className="font-display text-base font-bold text-ink">
          Why book flights with Global Connect?
        </h3>
        <ul className="mt-3 flex flex-col gap-3">
          {flightWhyBookPoints.map((point) => {
            const Icon = getIcon(point.icon);
            return (
              <li key={point.id} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-flights-blue-soft text-flights-blue">
                  <Icon size={15} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">
                    {point.text}
                  </span>
                  <span className="block text-[11px] text-body">
                    {point.description}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {savings > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Percent size={16} />
          </span>
          <p className="text-sm text-emerald-900">
            You could save up to{" "}
            <span className="font-display text-lg font-bold text-emerald-700">
              {formatPrice(savings, currency)}
            </span>{" "}
            by booking this flight today!
          </p>
        </div>
      )}
    </aside>
  );
}
