"use client";

import { useMemo, useState, type ReactNode } from "react";
import { FlightOffer, FlightsFilterState } from "@/types/flights";
import { formatPrice } from "@/lib/flights/format";
import { getIcon } from "@/lib/icons";

const Bell = getIcon("Bell");
const SlidersHorizontal = getIcon("SlidersHorizontal");
const ChevronDown = getIcon("ChevronDown");

const STOP_BUCKETS = [0, 1, 2] as const;

function minPriceFor(prices: number[]): number {
  return prices.length > 0 ? Math.min(...prices) : 0;
}

export default function FlightFilters({
  offers,
  originCode,
  currency,
  filters,
  onChange,
  onReset,
}: {
  offers: FlightOffer[];
  originCode: string;
  currency: string;
  filters: FlightsFilterState;
  onChange: (next: FlightsFilterState) => void;
  onReset: () => void;
}) {
  const [priceAlert, setPriceAlert] = useState(false);
  const [showAllAirlines, setShowAllAirlines] = useState(false);

  const bounds = useMemo(() => {
    if (offers.length === 0) return { min: 0, max: 0 };
    const prices = offers.map((offer) => offer.price);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [offers]);

  const stopFacets = useMemo(
    () =>
      STOP_BUCKETS.map((bucket) => ({
        bucket,
        price: minPriceFor(
          offers
            .filter((offer) =>
              bucket === 2 ? offer.stops >= 2 : offer.stops === bucket,
            )
            .map((offer) => offer.price),
        ),
      })),
    [offers],
  );

  const airlineFacets = useMemo(() => {
    const map = new Map<string, { name: string; price: number }>();
    offers.forEach((offer) => {
      const existing = map.get(offer.airlineCode);
      if (existing) {
        existing.price = Math.min(existing.price, offer.price);
      } else {
        map.set(offer.airlineCode, {
          name: offer.airlineName,
          price: offer.price,
        });
      }
    });
    return [...map.entries()]
      .map(([code, value]) => ({ code, ...value }))
      .sort((a, b) => a.price - b.price);
  }, [offers]);

  const visibleAirlines = showAllAirlines
    ? airlineFacets
    : airlineFacets.slice(0, 5);

  const toggleStop = (bucket: number) =>
    onChange({
      ...filters,
      stops: filters.stops.includes(bucket)
        ? filters.stops.filter((value) => value !== bucket)
        : [...filters.stops, bucket],
    });

  const toggleAirline = (code: string) =>
    onChange({
      ...filters,
      airlines: filters.airlines.includes(code)
        ? filters.airlines.filter((value) => value !== code)
        : [...filters.airlines, code],
    });

  return (
    <aside className="flex flex-col gap-4">
      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-bold text-ink">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-flights-blue-soft text-flights-blue">
              <Bell size={15} />
            </span>
            Price Alert
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={priceAlert}
            aria-label="Toggle price alert"
            onClick={() => setPriceAlert((value) => !value)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              priceAlert ? "bg-flights-blue" : "bg-line"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                priceAlert ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>
        <p className="mt-2 text-xs text-body">
          Get notified when prices drop
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <span className="flex items-center gap-2 text-sm font-bold text-ink">
            <SlidersHorizontal size={15} className="text-flights-blue" />
            Filters
          </span>
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-flights-blue transition-colors hover:text-flights-blue-dark"
          >
            Clear All
          </button>
        </div>

        <FilterBlock title="Stops">
          <ul className="flex flex-col gap-2.5">
            {stopFacets.map((facet) => (
              <li key={facet.bucket}>
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-body">
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={filters.stops.includes(facet.bucket)}
                      onChange={() => toggleStop(facet.bucket)}
                      className="h-4 w-4 shrink-0 accent-flights-blue"
                    />
                    {bucketLabel(facet.bucket)}
                  </span>
                  <span className="font-semibold text-ink">
                    {facet.price > 0
                      ? formatPrice(facet.price, currency)
                      : "—"}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </FilterBlock>

        <FilterBlock title="Price Range">
          <div className="flex items-center justify-between text-xs font-semibold text-ink">
            <span>{formatPrice(filters.priceMin, currency)}</span>
            <span>{formatPrice(filters.priceMax, currency)}</span>
          </div>
          <div className="mt-2 flex flex-col gap-2">
            <input
              type="range"
              aria-label="Minimum price"
              min={bounds.min}
              max={bounds.max}
              step={500}
              value={filters.priceMin}
              onChange={(event) =>
                onChange({
                  ...filters,
                  priceMin: Math.min(Number(event.target.value), filters.priceMax),
                })
              }
              className="w-full accent-flights-blue"
            />
            <input
              type="range"
              aria-label="Maximum price"
              min={bounds.min}
              max={bounds.max}
              step={500}
              value={filters.priceMax}
              onChange={(event) =>
                onChange({
                  ...filters,
                  priceMax: Math.max(Number(event.target.value), filters.priceMin),
                })
              }
              className="w-full accent-flights-blue"
            />
          </div>
        </FilterBlock>

        <FilterBlock title="Airlines">
          <ul className="flex flex-col gap-2.5">
            {visibleAirlines.map((airline) => (
              <li key={airline.code}>
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-body">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={filters.airlines.includes(airline.code)}
                      onChange={() => toggleAirline(airline.code)}
                      className="h-4 w-4 shrink-0 accent-flights-blue"
                    />
                    <span className="truncate">{airline.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-ink">
                    {formatPrice(airline.price, currency)}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          {airlineFacets.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllAirlines((value) => !value)}
              className="mt-3 flex items-center gap-1 text-xs font-semibold text-flights-blue transition-colors hover:text-flights-blue-dark"
            >
              {showAllAirlines ? "Show Less" : "Show More"}
              <ChevronDown
                size={13}
                className={`transition-transform ${
                  showAllAirlines ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
        </FilterBlock>

        <FilterBlock title={`Departure Time (${originCode})`} last>
          <div className="flex items-center justify-between text-xs font-semibold text-ink">
            <span>{formatHour(filters.departureFrom)}</span>
            <span>{formatHour(filters.departureTo)}</span>
          </div>
          <div className="mt-2 flex flex-col gap-2">
            <input
              type="range"
              aria-label="Earliest departure hour"
              min={0}
              max={24}
              value={filters.departureFrom}
              onChange={(event) =>
                onChange({
                  ...filters,
                  departureFrom: Math.min(
                    Number(event.target.value),
                    filters.departureTo - 1,
                  ),
                })
              }
              className="w-full accent-flights-blue"
            />
            <input
              type="range"
              aria-label="Latest departure hour"
              min={0}
              max={24}
              value={filters.departureTo}
              onChange={(event) =>
                onChange({
                  ...filters,
                  departureTo: Math.max(
                    Number(event.target.value),
                    filters.departureFrom + 1,
                  ),
                })
              }
              className="w-full accent-flights-blue"
            />
          </div>
        </FilterBlock>
      </div>
    </aside>
  );
}

function FilterBlock({
  title,
  children,
  last = false,
}: {
  title: string;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <div className={`py-4 ${last ? "" : "border-b border-line"}`}>
      <h3 className="text-sm font-bold text-ink">{title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function formatHour(hour: number): string {
  return `${String(hour % 24).padStart(2, "0")}:00`;
}

function bucketLabel(bucket: number): string {
  if (bucket === 0) return "Non Stop";
  if (bucket === 1) return "1 Stop";
  return "2+ Stops";
}
