"use client";

import { getIcon } from "@/lib/icons";

const ChevronDown = getIcon("ChevronDown");

export type FilterOption = {
  id: string;
  label: string;
  icon: string; // lucide-react icon name
};

export type SortOption = {
  id: string;
  label: string;
};

/**
 * Shared filter/sort toolbar for the listing pages. Renders as a fragment so
 * the parent's own vertical rhythm (its flex gap) still spaces the chips, the
 * result count and the grid.
 */
export default function FilterToolbar({
  filters,
  activeFilter,
  onFilterChange,
  count,
  countNoun,
  activeLabel,
  sort,
  sortOptions,
  onSortChange,
}: {
  filters: FilterOption[];
  activeFilter: string;
  onFilterChange: (id: string) => void;
  count: number;
  /** Singular noun; pluralised automatically from the count. */
  countNoun: string;
  activeLabel?: string;
  sort: string;
  sortOptions: SortOption[];
  onSortChange: (id: string) => void;
}) {
  return (
    <>
      <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {filters.map((filter) => {
            const Icon = getIcon(filter.icon);
            const isActive = filter.id === activeFilter;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(filter.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isActive
                    ? "border-brand-dark/20 bg-brand-dark/10 text-brand-dark"
                    : "border-line text-body hover:border-brand-dark/20 hover:text-brand-dark"
                }`}
              >
                <Icon size={15} />
                {filter.label}
              </button>
            );
          })}
        </div>

        <label className="flex shrink-0 items-center gap-2 text-xs font-medium text-body sm:text-sm">
          Sort By:
          <span className="relative">
            <select
              value={sort}
              onChange={(e) => onSortChange(e.target.value)}
              className="appearance-none rounded-lg border border-line bg-white py-2 pl-3 pr-8 text-xs font-semibold text-ink focus:outline-none sm:text-sm"
            >
              {sortOptions.map((option) => (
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

      <p className="text-sm text-body">
        <span className="font-bold text-ink">{count}</span>{" "}
        {count === 1 ? countNoun : `${countNoun}s`}
        {activeLabel && (
          <>
            {" "}
            in <span className="font-semibold text-ink">{activeLabel}</span>
          </>
        )}
      </p>
    </>
  );
}
