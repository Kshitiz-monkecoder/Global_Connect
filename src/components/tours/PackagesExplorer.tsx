"use client";

import { useMemo, useState } from "react";
import {
  PackageFilterState,
  TourFilterGroup,
  TourPackage,
} from "@/types/travel";
import FilterSidebar from "@/components/tours/FilterSidebar";
import TourResults from "@/components/tours/TourResults";
import { tourPackageFacets } from "@/data/site";

export const defaultPackageFilters: PackageFilterState = {
  search: "",
  scope: [],
  region: "All Regions",
  budgets: [],
  maxPrice: 200000,
  duration: "Any Duration",
  month: "Any Month",
  theme: "All Themes",
  rating: "Any Rating",
  offers: [],
};

function parsePrice(price: string) {
  return Number(price.replace(/,/g, ""));
}

function matchesBudget(price: number, band: string) {
  switch (band) {
    case "under-25k":
      return price < 25000;
    case "25k-50k":
      return price >= 25000 && price < 50000;
    case "50k-1l":
      return price >= 50000 && price <= 100000;
    case "above-1l":
      return price > 100000;
    default:
      return true;
  }
}

function matchesDuration(nights: number, band: string) {
  switch (band) {
    case "1-3 Nights":
      return nights <= 3;
    case "4-6 Nights":
      return nights >= 4 && nights <= 6;
    case "7-9 Nights":
      return nights >= 7 && nights <= 9;
    case "10+ Nights":
      return nights >= 10;
    default:
      return true;
  }
}

function ratingFloor(value: string) {
  const match = value.match(/\d\.\d/);
  return match ? Number(match[0]) : 0;
}

export default function PackagesExplorer({
  packages,
  groups,
}: {
  packages: TourPackage[];
  groups: TourFilterGroup[];
}) {
  const [filters, setFilters] =
    useState<PackageFilterState>(defaultPackageFilters);

  const filtered = useMemo(
    () =>
      packages.filter((pkg) => {
        const price = parsePrice(pkg.price);

        if (filters.search.trim()) {
          const haystack = `${pkg.title} ${pkg.route}`.toLowerCase();
          if (!haystack.includes(filters.search.trim().toLowerCase())) {
            return false;
          }
        }

        if (price > filters.maxPrice) return false;

        if (
          filters.budgets.length > 0 &&
          !filters.budgets.some((band) => matchesBudget(price, band))
        ) {
          return false;
        }

        const floor = ratingFloor(filters.rating);
        if (floor > 0 && pkg.rating < floor) return false;

        const facets = tourPackageFacets[pkg.id];
        if (!facets) return true;

        if (
          filters.scope.length > 0 &&
          !filters.scope.includes(facets.scope)
        ) {
          return false;
        }

        if (filters.region !== "All Regions" && facets.region !== filters.region) {
          return false;
        }

        if (
          filters.duration !== "Any Duration" &&
          !matchesDuration(facets.nights, filters.duration)
        ) {
          return false;
        }

        if (filters.month !== "Any Month" && !facets.months.includes(filters.month)) {
          return false;
        }

        if (filters.theme !== "All Themes" && !facets.themes.includes(filters.theme)) {
          return false;
        }

        if (
          filters.offers.length > 0 &&
          !filters.offers.some((offer) => facets.offers.includes(offer))
        ) {
          return false;
        }

        return true;
      }),
    [packages, filters]
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start lg:gap-8">
      <FilterSidebar
        groups={groups}
        value={filters}
        onChange={setFilters}
        onClear={() => setFilters(defaultPackageFilters)}
      />
      <TourResults packages={filtered} total={packages.length} />
    </div>
  );
}
