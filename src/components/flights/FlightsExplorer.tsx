"use client";

import { useCallback, useMemo, useState } from "react";
import {
  FlightOffer,
  FlightQuery,
  FlightSearchResult,
  FlightSortId,
  FlightsFilterState,
} from "@/types/flights";
import { flightSortOptions } from "@/data/flights";
import { airportCity } from "@/lib/flights/airports";
import { formatDateLabel, timeToMinutes } from "@/lib/flights/format";
import { flightQueryToParams } from "@/lib/flights/query";
import FlightCard, { FlightBadgeTone } from "@/components/flights/FlightCard";
import FlightCardSkeleton from "@/components/flights/FlightCardSkeleton";
import FlightSearchBar from "@/components/flights/FlightSearchBar";
import FlightFilters from "@/components/flights/FlightFilters";
import FlightSortTabs from "@/components/flights/FlightSortTabs";
import FlightSidebar from "@/components/flights/FlightSidebar";
import FlightPagination from "@/components/flights/FlightPagination";
import { getIcon } from "@/lib/icons";

const TriangleAlert = getIcon("TriangleAlert");
const Zap = getIcon("Zap");

const PAGE_SIZE = 4;

const DIRECTIONAL: FlightSortId[] = [
  "price",
  "duration",
  "departure",
  "arrival",
  "airlines",
];

function deriveFilters(offers: FlightOffer[]): FlightsFilterState {
  if (offers.length === 0) {
    return {
      stops: [],
      airlines: [],
      priceMin: 0,
      priceMax: 0,
      departureFrom: 0,
      departureTo: 24,
    };
  }
  const prices = offers.map((offer) => offer.price);
  return {
    stops: [],
    airlines: [],
    priceMin: Math.min(...prices),
    priceMax: Math.max(...prices),
    departureFrom: 0,
    departureTo: 24,
  };
}

function recommendedScore(offer: FlightOffer): number {
  return offer.price + offer.durationMinutes * 8 + offer.stops * 900;
}

function computeBadges(
  offers: FlightOffer[],
): Map<string, { label: string; tone: FlightBadgeTone }> {
  const badges = new Map<string, { label: string; tone: FlightBadgeTone }>();
  if (offers.length === 0) return badges;

  const best = [...offers].sort(
    (a, b) => recommendedScore(a) - recommendedScore(b),
  )[0];
  const quickest = [...offers].sort(
    (a, b) => a.durationMinutes - b.durationMinutes,
  )[0];
  const cheapest = [...offers].sort((a, b) => a.price - b.price)[0];

  badges.set(best.id, { label: "Best Recommended", tone: "best" });
  if (!badges.has(quickest.id)) {
    badges.set(quickest.id, { label: "Quickest", tone: "quickest" });
  }
  if (!badges.has(cheapest.id)) {
    badges.set(cheapest.id, { label: "Cheapest", tone: "cheapest" });
  }
  return badges;
}

export default function FlightsExplorer({
  initialQuery,
  initialResult,
}: {
  initialQuery: FlightQuery;
  initialResult: FlightSearchResult;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState(initialResult);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<FlightSortId>("recommended");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const [filters, setFilters] = useState<FlightsFilterState>(() =>
    deriveFilters(initialResult.offers),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const runSearch = useCallback(async (next: FlightQuery) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/flights/search?${flightQueryToParams(next).toString()}`,
        { cache: "no-store" },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? `Search failed (HTTP ${response.status})`);
      }
      const data = payload as FlightSearchResult;
      setQuery(data.query ?? next);
      setResult(data);
      setFilters(deriveFilters(data.offers));
      setSelectedId(null);
      setPage(1);
    } catch (searchError) {
      setError(
        searchError instanceof Error ? searchError.message : "Search failed",
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const handleSort = (id: FlightSortId) => {
    setPage(1);
    if (id === sort && DIRECTIONAL.includes(id)) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSort(id);
    setDirection("asc");
  };

  const resetFilters = () => {
    setFilters(deriveFilters(result.offers));
    setPage(1);
  };

  const handleFiltersChange = (next: FlightsFilterState) => {
    setFilters(next);
    setPage(1);
  };

  const visible = useMemo(() => {
    const filtered = result.offers.filter((offer) => {
      const hour = Math.floor(timeToMinutes(offer.departure.time) / 60);
      if (
        filters.stops.length > 0 &&
        !filters.stops.includes(Math.min(offer.stops, 2))
      ) {
        return false;
      }
      if (
        filters.airlines.length > 0 &&
        !filters.airlines.includes(offer.airlineCode)
      ) {
        return false;
      }
      if (offer.price < filters.priceMin || offer.price > filters.priceMax) {
        return false;
      }
      if (hour < filters.departureFrom || hour >= filters.departureTo) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      switch (sort) {
        case "price":
          return a.price - b.price;
        case "duration":
          return a.durationMinutes - b.durationMinutes;
        case "departure":
          return timeToMinutes(a.departure.time) - timeToMinutes(b.departure.time);
        case "arrival":
          return timeToMinutes(a.arrival.time) - timeToMinutes(b.arrival.time);
        case "airlines":
          return a.airlineName.localeCompare(b.airlineName);
        case "picks":
          return a.stops - b.stops || a.price - b.price;
        default:
          return recommendedScore(a) - recommendedScore(b);
      }
    });

    return direction === "desc" ? sorted.reverse() : sorted;
  }, [result.offers, filters, sort, direction]);

  const badges = useMemo(() => computeBadges(result.offers), [result.offers]);

  const outbound = formatDateLabel(query.departureDate);
  const routeLabel = `${airportCity(query.origin)} (${query.origin}) \u2192 ${airportCity(
    query.destination,
  )} (${query.destination})`;

  const countLabel =
    visible.length === result.count
      ? `${result.count} flights found`
      : `${visible.length} of ${result.count} flights`;

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pagedOffers = visible.slice(pageStart, pageStart + PAGE_SIZE);

  const goToPage = (next: number) => {
    setPage(next);
    document
      .getElementById("flight-results")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleModify = () => {
    const form = document.getElementById("flight-search");
    if (!form) return;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    const input = form.querySelector("input");
    if (input instanceof HTMLInputElement) input.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <FlightSearchBar query={query} onSearch={runSearch} busy={busy} />

      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[240px_minmax(0,1fr)_280px] xl:items-start">
        <div className="order-2 xl:order-none">
          <FlightFilters
            offers={result.offers}
            originCode={query.origin}
            currency={result.currency}
            filters={filters}
            onChange={handleFiltersChange}
            onReset={resetFilters}
          />
        </div>

        <div id="flight-results" className="order-first min-w-0 scroll-mt-6 xl:order-none">
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Select your departure flight
          </h1>
          <p className="mt-2 text-sm text-body">
            {routeLabel} &middot; {outbound.date} &middot; {countLabel}
          </p>

          {error && (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {!error && result.source === "duffel" && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Zap size={12} />
              Live fares from Duffel, converted to USD
            </p>
          )}

          {!error && result.source === "demo" && result.notice && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
              <TriangleAlert size={14} className="mt-0.5 shrink-0" />
              {result.notice}
            </p>
          )}

          <div className="mt-4">
            <FlightSortTabs
              options={flightSortOptions}
              active={sort}
              onChange={handleSort}
            />
          </div>

          <div className="mt-4 flex flex-col gap-3" aria-busy={busy}>
            {busy ? (
              <>
                <p role="status" aria-live="polite" className="sr-only">
                  Searching for flights
                </p>
                {Array.from({ length: PAGE_SIZE }).map((_, index) => (
                  <FlightCardSkeleton key={index} />
                ))}
              </>
            ) : (
              <>
                {pagedOffers.map((offer) => (
                  <FlightCard
                    key={offer.id}
                    offer={offer}
                    badge={badges.get(offer.id)}
                    selected={selectedId === offer.id}
                    onSelect={(selected) =>
                      setSelectedId((current) =>
                        current === selected.id ? null : selected.id,
                      )
                    }
                  />
                ))}

                {visible.length === 0 && (
                  <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-sm">
                    <p className="text-sm font-semibold text-ink">
                      No flights match your filters
                    </p>
                    <p className="mt-1 text-xs text-body">
                      Try widening the price range or clearing the selected stops.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-4 rounded-xl bg-flights-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-flights-blue-dark"
                    >
                      Clear Filters
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {!busy && (
            <FlightPagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={visible.length}
              pageSize={PAGE_SIZE}
              onPageChange={goToPage}
            />
          )}
        </div>

        <div className="order-3 xl:order-none">
          <FlightSidebar
            query={query}
            offers={result.offers}
            currency={result.currency}
            onModify={handleModify}
          />
        </div>
      </div>
    </div>
  );
}
