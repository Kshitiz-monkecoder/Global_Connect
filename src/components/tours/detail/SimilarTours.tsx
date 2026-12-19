"use client";

import { useRef } from "react";
import Link from "next/link";
import PackageCard from "@/components/travel/PackageCard";
import type { TripCardView } from "@/types/catalog";
import { getIcon } from "@/lib/icons";

const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

const SCROLL_AMOUNT = 300;

export default function SimilarTours({
  trips,
  currentSlug,
}: {
  trips: TripCardView[];
  currentSlug: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const others = trips.filter((trip) => trip.slug !== currentSlug);

  if (others.length === 0) return null;

  const scroll = (direction: -1 | 1) =>
    trackRef.current?.scrollBy({
      left: direction * SCROLL_AMOUNT,
      behavior: "smooth",
    });

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
          You May Also Like
        </h2>
        <div className="flex items-center gap-3">
          <Link
            href="/tours"
            className="hidden items-center gap-1 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark sm:flex"
          >
            View All Packages
            <ChevronRight size={14} />
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Scroll left"
              onClick={() => scroll(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-body transition-colors hover:bg-cream"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Scroll right"
              onClick={() => scroll(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-body transition-colors hover:bg-cream"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        className="mt-5 flex gap-5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {others.map((trip) => (
          <div key={trip.id} className="w-[240px] shrink-0 sm:w-[260px]">
            <PackageCard trip={trip} />
          </div>
        ))}
      </div>
    </section>
  );
}
