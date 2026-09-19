"use client";

import { FlightSortId, FlightSortOption } from "@/types/flights";
import { getIcon } from "@/lib/icons";

const ArrowUpDown = getIcon("ArrowUpDown");
const Star = getIcon("Star");

const DIRECTIONAL: FlightSortId[] = [
  "price",
  "duration",
  "departure",
  "arrival",
  "airlines",
];

export default function FlightSortTabs({
  options,
  active,
  onChange,
}: {
  options: FlightSortOption[];
  active: FlightSortId;
  onChange: (id: FlightSortId) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line">
      {options.map((option) => {
        const isActive = option.id === active;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={isActive}
            className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
              isActive
                ? "border-flights-blue text-flights-blue"
                : "border-transparent text-body hover:text-ink"
            }`}
          >
            {option.id === "picks" ? (
              <Star
                size={13}
                className={isActive ? "fill-flights-blue" : "text-current"}
              />
            ) : null}
            {option.label}
            {DIRECTIONAL.includes(option.id) ? (
              <ArrowUpDown size={12} className="opacity-70" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
