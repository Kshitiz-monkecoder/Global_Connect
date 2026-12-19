"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import ThemeCard from "@/components/travel/ThemeCard";
import { getIcon } from "@/lib/icons";
import type { TourTheme } from "@/types/travel";

const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

const SCROLL_AMOUNT = 320;

export default function ExploreThemes({ themes }: { themes: TourTheme[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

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

  if (themes.length === 0) return null;

  const scroll = (direction: 1 | -1) => {
    trackRef.current?.scrollBy({ left: direction * SCROLL_AMOUNT, behavior: "smooth" });
  };

  return (
    <div className="relative min-w-0 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <h3 className="font-display text-lg font-bold text-ink sm:text-xl">
        Explore Tours by Interest
      </h3>

      <div className="relative mt-5 min-w-0">
        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden"
        >
          {themes.map((theme) => (
            <ThemeCard key={theme.id} theme={theme} />
          ))}
        </div>

        {canScrollLeft && (
          <button
            type="button"
            aria-label="Scroll themes left"
            onClick={() => scroll(-1)}
            className="absolute left-0 top-1/2 z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition-colors hover:bg-cream"
          >
            <ChevronLeft size={16} />
          </button>
        )}

        {canScrollRight && (
          <button
            type="button"
            aria-label="Scroll themes right"
            onClick={() => scroll(1)}
            className="absolute right-0 top-1/2 z-10 flex h-9 w-9 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition-colors hover:bg-cream"
          >
            <ChevronRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
