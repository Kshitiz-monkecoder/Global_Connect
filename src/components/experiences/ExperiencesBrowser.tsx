"use client";

import { useMemo, useState } from "react";
import {
  Experience,
  ExperienceType,
  ExperienceTypeFilter,
} from "@/types/travel";
import ExperienceCard from "@/components/travel/ExperienceCard";
import ExperienceTypeStrip from "@/components/experiences/ExperienceTypeStrip";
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

export default function ExperiencesBrowser({
  experiences,
  filters,
}: {
  experiences: Experience[];
  filters: ExperienceTypeFilter[];
}) {
  const [activeFilter, setActiveFilter] =
    useState<ExperienceTypeFilter["id"]>("all");
  const [sort, setSort] = useState<SortId>("recommended");

  const accentFor = (type: ExperienceType) =>
    filters.find((filter) => filter.id === type)?.accent ?? "#123322";

  const visible = useMemo(() => {
    const list =
      activeFilter === "all"
        ? experiences
        : experiences.filter((experience) => experience.type === activeFilter);

    const sorted = [...list];
    if (sort === "price-low") {
      sorted.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    } else if (sort === "price-high") {
      sorted.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    } else if (sort === "rating") {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  }, [activeFilter, sort, experiences]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ExperienceTypeStrip
        filters={filters}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <p className="text-sm text-body">
          <span className="font-bold text-ink">{visible.length}</span>{" "}
          {visible.length === 1 ? "experience" : "experiences"}
          {activeFilter !== "all" && (
            <>
              {" "}
              in <span className="font-semibold text-ink">{activeFilter}</span>
            </>
          )}
        </p>

        <label className="flex items-center gap-2 text-xs font-medium text-body sm:text-sm">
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

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((experience) => (
            <ExperienceCard
              key={experience.id}
              experience={experience}
              accent={accentFor(experience.type)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-body">
          No experiences in this category yet. Try another one.
        </div>
      )}
    </div>
  );
}
