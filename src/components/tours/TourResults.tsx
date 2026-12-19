"use client";

import { TRIP_SORTS, type TripSortId } from "@/lib/trips/filters";
import { pageList } from "@/lib/admin/pagination";
import PackageCard from "@/components/travel/PackageCard";
import EmptyState from "@/components/feedback/EmptyState";
import type { TripCardView } from "@/types/catalog";
import { getIcon } from "@/lib/icons";

const ChevronDown = getIcon("ChevronDown");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export default function TourResults({
  trips,
  total,
  page,
  pageSize,
  totalPages,
  sort,
  pending,
  onSortChange,
  onPageChange,
  onClear,
}: {
  trips: TripCardView[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sort: TripSortId;
  pending: boolean;
  onSortChange: (sort: TripSortId) => void;
  onPageChange: (page: number) => void;
  onClear: () => void;
}) {
  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(total, page * pageSize);
  const pages = pageList(page, totalPages);

  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-sm">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink" aria-live="polite">
            {pending ? "Updating results\u2026" : `${total} trips found`}
          </p>
          {total > 0 && (
            <p className="mt-0.5 text-xs text-body">
              Showing {rangeStart}&ndash;{rangeEnd} of {total}
            </p>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm text-body">
          Sort By:
          <span className="relative">
            <select
              aria-label="Sort trips"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as TripSortId)}
              className="appearance-none rounded-lg border border-line bg-white py-2 pl-3 pr-8 text-sm font-semibold text-ink focus:outline-none"
            >
              {TRIP_SORTS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-body"
            />
          </span>
        </label>
      </div>

      <div
        id="tours-results"
        aria-busy={pending || undefined}
        className={`mt-5 transition-opacity duration-200 ${
          pending ? "pointer-events-none opacity-50" : ""
        }`}
      >
        {trips.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {trips.map((trip) => (
              <PackageCard key={trip.id} trip={trip} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="Search"
            title="No trips match these filters"
            body="Try widening your budget or clearing a filter."
            action={
              <button
                type="button"
                onClick={onClear}
                className="rounded-xl bg-brand-dark px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
              >
                Clear filters
              </button>
            }
          />
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-8 flex flex-wrap items-center justify-center gap-1.5"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1 || pending}
            onClick={() => onPageChange(page - 1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>

          {pages.map((item, index) =>
            item === "..." ? (
              <span
                key={`gap-${index}`}
                className="flex h-9 w-9 items-center justify-center text-sm text-body"
              >
                &hellip;
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === page ? "page" : undefined}
                disabled={pending}
                onClick={() => onPageChange(item)}
                className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition-colors ${
                  item === page
                    ? "bg-brand-dark text-white"
                    : "border border-line bg-white text-ink hover:bg-cream"
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            aria-label="Next page"
            disabled={page >= totalPages || pending}
            onClick={() => onPageChange(page + 1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}
