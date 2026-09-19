"use client";

import { useMemo, useState } from "react";
import { TourPackage } from "@/types/travel";
import PackageCard from "@/components/travel/PackageCard";
import { getIcon } from "@/lib/icons";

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

export default function TourResults({
  packages,
  total,
}: {
  packages: TourPackage[];
  total: number;
}) {
  const [sort, setSort] = useState<SortId>("recommended");

  const sorted = useMemo(() => {
    const list = [...packages];
    if (sort === "price-low") {
      list.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    } else if (sort === "price-high") {
      list.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    } else if (sort === "rating") {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [sort, packages]);

  const countLabel =
    packages.length === total
      ? `${total} Packages`
      : `${packages.length} of ${total} Packages`;

  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-sm">
        <p className="text-sm text-body">
          Showing <span className="font-semibold text-ink">{countLabel}</span>
        </p>

        <label className="flex items-center gap-2 text-sm text-body">
          Sort By:
          <span className="relative">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortId)}
              className="appearance-none rounded-lg border border-line bg-white py-2 pl-3 pr-8 text-sm font-semibold text-ink focus:outline-none"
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

      {sorted.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              href={`/tours/${pkg.id}`}
              badge={pkg.badge}
              inclusions={pkg.inclusions}
            />
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-body">
          No packages match these filters. Try widening the budget or clearing a
          filter.
        </div>
      )}
    </div>
  );
}
