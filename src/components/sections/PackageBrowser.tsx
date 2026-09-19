"use client";

import { useMemo, useState } from "react";
import { PackageFilter, PackageFilterId, PackageItem } from "@/types/travel";
import { getIcon } from "@/lib/icons";
import PackageCard from "@/components/travel/PackageCard";

const ChevronDown = getIcon("ChevronDown");

type SortId = "recommended" | "price-low" | "price-high" | "rating";

const sortOptions: { id: SortId; label: string }[] = [
  { id: "recommended", label: "Recommended" },
  { id: "price-low", label: "Price: Low to High" },
  { id: "price-high", label: "Price: High to Low" },
  { id: "rating", label: "Highest Rated" },
];

function parsePrice(price: string) {
  return Number(price.replace(/,/g, ""));
}

export default function PackageBrowser({
  filters,
  packages,
}: {
  filters: PackageFilter[];
  packages: PackageItem[];
}) {
  const [activeFilter, setActiveFilter] = useState<PackageFilterId>("all");
  const [sort, setSort] = useState<SortId>("recommended");

  const filteredPackages = useMemo(() => {
    const list =
      activeFilter === "all"
        ? packages
        : packages.filter((pkg) => pkg.categories.includes(activeFilter));

    const sorted = [...list];
    if (sort === "price-low") {
      sorted.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    } else if (sort === "price-high") {
      sorted.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    } else if (sort === "rating") {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  }, [activeFilter, sort, packages]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {filters.map((filter) => {
            const Icon = getIcon(filter.icon);
            const isActive = filter.id === activeFilter;
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveFilter(filter.id)}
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
              onChange={(e) => setSort(e.target.value as SortId)}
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

      {filteredPackages.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {filteredPackages.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-body">
          No packages found in this category yet. Try another filter.
        </div>
      )}
    </div>
  );
}
