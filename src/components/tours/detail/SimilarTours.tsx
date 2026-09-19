"use client";

import { useRef } from "react";
import PackageCard from "@/components/travel/PackageCard";
import { TourPackage } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

const SCROLL_AMOUNT = 300;

export default function SimilarTours({
  packages,
  currentId,
}: {
  packages: TourPackage[];
  currentId: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const others = packages.filter((pkg) => pkg.id !== currentId);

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
          <button
            type="button"
            className="hidden items-center gap-1 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark sm:flex"
          >
            View All Packages
            <ChevronRight size={14} />
          </button>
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
        {others.map((pkg) => (
          <div key={pkg.id} className="w-[240px] shrink-0 sm:w-[260px]">
            <PackageCard
              pkg={pkg}
              href={`/tours/${pkg.id}`}
              badge={pkg.badge}
              inclusions={pkg.inclusions}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
