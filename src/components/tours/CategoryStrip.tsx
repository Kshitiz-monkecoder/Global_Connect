"use client";

import { useRef } from "react";
import { toursCategories } from "@/data/site";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");
const SCROLL_AMOUNT = 340;

export default function CategoryStrip() {
  const trackRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex gap-5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-7 [&::-webkit-scrollbar]:hidden"
      >
        {toursCategories.map((category) => {
          const Icon = getIcon(category.icon);
          return (
            <a
              key={category.id}
              href="#tours-results"
              className="group flex w-[100px] shrink-0 flex-col items-center gap-2.5 text-center sm:w-[108px]"
            >
              <span
                className="flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-y-0.5"
                style={{ backgroundColor: category.soft, color: category.accent }}
              >
                <Icon size={24} />
              </span>
              <span className="text-xs font-medium leading-snug text-ink">
                {category.label}
              </span>
            </a>
          );
        })}
      </div>

      <button
        type="button"
        aria-label="Scroll categories right"
        onClick={() =>
          trackRef.current?.scrollBy({ left: SCROLL_AMOUNT, behavior: "smooth" })
        }
        className="absolute -right-1 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition-colors hover:bg-cream"
      >
        <ChevronRight size={17} />
      </button>
    </div>
  );
}
