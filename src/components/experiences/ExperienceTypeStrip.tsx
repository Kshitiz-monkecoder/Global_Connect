"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExperienceTypeFilter } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

const SCROLL_AMOUNT = 340;

export default function ExperienceTypeStrip({
  filters,
  activeFilter,
  onFilterChange,
}: {
  filters: ExperienceTypeFilter[];
  activeFilter: ExperienceTypeFilter["id"];
  onFilterChange: (id: ExperienceTypeFilter["id"]) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  const scroll = (direction: 1 | -1) =>
    trackRef.current?.scrollBy({ left: direction * SCROLL_AMOUNT, behavior: "smooth" });

  return (
    <div className="relative min-w-0">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden"
      >
        {filters.map((filter) => {
          const Icon = getIcon(filter.icon);
          const isActive = filter.id === activeFilter;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onFilterChange(filter.id)}
              className="group flex w-[104px] shrink-0 snap-start flex-col items-center gap-2.5 text-center sm:w-[112px]"
            >
              <span
                style={{
                  backgroundColor: filter.soft,
                  color: filter.accent,
                  outline: `2px solid ${isActive ? filter.accent : "transparent"}`,
                  outlineOffset: "3px",
                }}
                className={`flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-y-0.5 ${
                  isActive ? "scale-105" : ""
                }`}
              >
                <Icon size={24} />
              </span>
              <span
                className={`text-xs leading-snug ${
                  isActive ? "font-semibold text-ink" : "font-medium text-body"
                }`}
              >
                {filter.label}
              </span>
            </button>
          );
        })}
      </div>

      {canScrollLeft && (
        <button
          type="button"
          aria-label="Scroll experience types left"
          onClick={() => scroll(-1)}
          className="absolute -left-2 top-7 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition-colors hover:bg-cream"
        >
          <ChevronLeft size={17} />
        </button>
      )}

      {canScrollRight && (
        <button
          type="button"
          aria-label="Scroll experience types right"
          onClick={() => scroll(1)}
          className="absolute -right-2 top-7 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition-colors hover:bg-cream"
        >
          <ChevronRight size={17} />
        </button>
      )}
    </div>
  );
}
