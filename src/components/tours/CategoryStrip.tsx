"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { getIcon } from "@/lib/icons";
import type { TourTheme } from "@/types/travel";

const ChevronRight = getIcon("ChevronRight");
const Globe = getIcon("Globe");
const SCROLL_AMOUNT = 340;

const THEME_STYLES: Record<string, { icon: string; accent: string; soft: string }> = {
  Honeymoon: { icon: "Heart", accent: "#e0508f", soft: "#fdeaf3" },
  Family: { icon: "Users", accent: "#e07b39", soft: "#fdf1e7" },
  Adventure: { icon: "Mountain", accent: "#e07b39", soft: "#fdf1e7" },
  Beach: { icon: "Palmtree", accent: "#2f7fd4", soft: "#e9f2fd" },
  Culture: { icon: "Landmark", accent: "#673beb", soft: "#efeafe" },
  Luxury: { icon: "Gem", accent: "#2f7fd4", soft: "#e9f2fd" },
  Snow: { icon: "CableCar", accent: "#2f7fd4", soft: "#e9f2fd" },
  Wildlife: { icon: "Binoculars", accent: "#1f9254", soft: "#e8f6ee" },
  Pilgrimage: { icon: "Landmark", accent: "#e07b39", soft: "#fdf1e7" },
};

const DEFAULT_STYLE = { icon: "Globe", accent: "#123322", soft: "#f1ede3" };

export default function CategoryStrip({ themes }: { themes: TourTheme[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTheme = searchParams.get("theme") ?? "";

  if (themes.length === 0) return null;

  const hrefFor = (theme?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (theme) params.set("theme", theme);
    else params.delete("theme");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex gap-5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-7 [&::-webkit-scrollbar]:hidden"
      >
        <Link
          href={hrefFor()}
          aria-current={activeTheme === "" ? "page" : undefined}
          className="group flex w-[100px] shrink-0 flex-col items-center gap-2.5 text-center sm:w-[108px]"
        >
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-y-0.5 ${
              activeTheme === "" ? "ring-2 ring-brand-dark/30" : ""
            }`}
            style={{ backgroundColor: DEFAULT_STYLE.soft, color: DEFAULT_STYLE.accent }}
          >
            <Globe size={24} />
          </span>
          <span className="text-xs font-medium leading-snug text-ink">All Trips</span>
        </Link>

        {themes.map((theme) => {
          const style = THEME_STYLES[theme.label] ?? DEFAULT_STYLE;
          const Icon = getIcon(style.icon);
          const active = activeTheme === theme.label;
          return (
            <Link
              key={theme.id}
              href={hrefFor(theme.label)}
              aria-current={active ? "page" : undefined}
              className="group flex w-[100px] shrink-0 flex-col items-center gap-2.5 text-center sm:w-[108px]"
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-y-0.5 ${
                  active ? "ring-2 ring-brand-dark/30" : ""
                }`}
                style={{ backgroundColor: style.soft, color: style.accent }}
              >
                <Icon size={24} />
              </span>
              <span className="text-xs font-medium leading-snug text-ink">
                {theme.label}
              </span>
            </Link>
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
