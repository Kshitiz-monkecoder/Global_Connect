"use client";

import { useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Currency } from "@/config/currency";
import FilterSidebar from "@/components/tours/FilterSidebar";
import TourResults from "@/components/tours/TourResults";
import type { CountryOption } from "@/components/travel/TravelFields";
import type { TripSortId } from "@/lib/trips/filters";
import type { TripSearch } from "@/lib/trips/searchParams";
import type { TripCardView } from "@/types/catalog";

export default function TripsExplorer({
  state,
  currency,
  trips,
  total,
  page,
  pageSize,
  totalPages,
  hasReviews,
  themes,
  countries,
  aside,
}: {
  state: TripSearch;
  currency: Currency;
  trips: TripCardView[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasReviews: boolean;
  themes: string[];
  countries?: CountryOption[];
  aside?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const navigate = (params: URLSearchParams) => {
    const query = params.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    startTransition(() => {
      router.replace(url, { scroll: false });
    });
  };

  const update = (patch: Partial<TripSearch>, resetPage = true) => {
    const params = new URLSearchParams(searchParams.toString());

    for (const [key, raw] of Object.entries(patch)) {
      if (
        raw === undefined ||
        raw === null ||
        raw === "" ||
        (key === "sort" && raw === "recommended") ||
        (key === "page" && raw === 1)
      ) {
        params.delete(key);
      } else {
        params.set(key, String(raw));
      }
    }

    if (resetPage) params.delete("page");
    navigate(params);
  };

  const clearAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of [
      "country",
      "q",
      "duration",
      "budget",
      "theme",
      "month",
      "rating",
      "sort",
      "page",
    ]) {
      params.delete(key);
    }
    navigate(params);
  };

  return (
    <div
      className={`grid grid-cols-1 gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start lg:gap-8 ${
        aside ? "xl:grid-cols-[264px_minmax(0,1fr)_300px]" : ""
      }`}
    >
      <FilterSidebar
        state={state}
        currency={currency}
        themes={themes}
        countries={countries}
        hasReviews={hasReviews}
        pending={pending}
        onChange={(patch) => update(patch)}
        onClear={clearAll}
      />

      <TourResults
        trips={trips}
        total={total}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        sort={state.sort}
        pending={pending}
        onSortChange={(sort: TripSortId) => update({ sort })}
        onPageChange={(nextPage) => update({ page: nextPage }, false)}
        onClear={clearAll}
      />

      {aside && <div className="hidden xl:block">{aside}</div>}
    </div>
  );
}
