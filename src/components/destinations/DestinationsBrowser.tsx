"use client";

import { useMemo, useState } from "react";
import { Destination, DestinationFilter } from "@/types/travel";
import DestinationCard from "@/components/travel/DestinationCard";
import FilterToolbar from "@/components/shared/FilterToolbar";

type SortId = "recommended" | "tours" | "az";

const sortOptions: { id: SortId; label: string }[] = [
  { id: "recommended", label: "Recommended" },
  { id: "tours", label: "Most Tours" },
  { id: "az", label: "Name: A to Z" },
];

export default function DestinationsBrowser({
  destinations,
  filters,
}: {
  destinations: Destination[];
  filters: DestinationFilter[];
}) {
  const [activeFilter, setActiveFilter] = useState<DestinationFilter["id"]>("all");
  const [sort, setSort] = useState<SortId>("recommended");

  const visible = useMemo(() => {
    const list =
      activeFilter === "all"
        ? destinations
        : destinations.filter((destination) => destination.region === activeFilter);

    const sorted = [...list];
    if (sort === "tours") {
      sorted.sort((a, b) => b.tourCount - a.tourCount);
    } else if (sort === "az") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    return sorted;
  }, [activeFilter, sort, destinations]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <FilterToolbar
        filters={filters}
        activeFilter={activeFilter}
        onFilterChange={(id) => setActiveFilter(id as DestinationFilter["id"])}
        count={visible.length}
        countNoun="destination"
        activeLabel={activeFilter === "all" ? undefined : activeFilter}
        sort={sort}
        sortOptions={sortOptions}
        onSortChange={(id) => setSort(id as SortId)}
      />

      {visible.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((destination) => (
            <DestinationCard
              key={destination.id}
              destination={destination}
              showRegion
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-body">
          No destinations in this region yet. Try another region.
        </div>
      )}
    </div>
  );
}
