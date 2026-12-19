"use client";

import { useState } from "react";
import Image from "next/image";
import Price from "@/components/currency/Price";
import { formatDuration } from "@/lib/format";
import type { TripCardView } from "@/types/catalog";
import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");
const BedDouble = getIcon("BedDouble");
const Globe = getIcon("Globe");
const Building2 = getIcon("Building2");

const BADGE_ACCENTS: Record<string, string> = {
  Bestseller: "#1f9254",
  Popular: "#673beb",
  New: "#dc2626",
  "Value Deal": "#e07b39",
  Seasonal: "#e0508f",
};

export default function PackageHeroBanner({
  banners,
}: {
  banners: TripCardView[];
}) {
  const [index, setIndex] = useState(0);

  if (banners.length === 0) return null;

  const safeIndex = Math.min(index, banners.length - 1);
  const banner = banners[safeIndex];
  const cities = banner.route
    .split(/\s*(?:\u2022|-)\s*/)
    .filter(Boolean).length;
  const badgeLabel = banner.badge ?? "Featured";
  const badgeAccent = BADGE_ACCENTS[badgeLabel] ?? "#c4871f";

  const goPrev = () =>
    setIndex((i) => (i - 1 + banners.length) % banners.length);
  const goNext = () => setIndex((i) => (i + 1) % banners.length);

  return (
    <div className="relative h-[280px] w-full overflow-hidden rounded-2xl shadow-lg sm:h-[320px] lg:h-[360px]">
      <Image
        key={banner.heroImage}
        src={banner.heroImage}
        alt={banner.title}
        fill
        sizes="(max-width: 1024px) 100vw, 700px"
        priority
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/10" />

      <span
        className="absolute left-4 top-4 rounded-md px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white shadow"
        style={{ backgroundColor: badgeAccent }}
      >
        {badgeLabel}
      </span>

      {banner.reviewCount > 0 ? (
        <span className="absolute left-4 top-12 flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
          <Star size={13} className="fill-brand-gold text-brand-gold" />
          {banner.ratingAvg.toFixed(1)}/5
          <span className="font-normal text-white/75">
            ({banner.reviewCount})
          </span>
        </span>
      ) : (
        <span className="absolute left-4 top-12 rounded-full bg-black/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
          New
        </span>
      )}

      {banners.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous package"
            onClick={goPrev}
            className="absolute left-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white sm:flex"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            aria-label="Next package"
            onClick={goNext}
            className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
          >
            <ChevronRight size={17} />
          </button>
        </>
      )}

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 sm:p-5">
        <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
          {banner.title.toUpperCase()}
        </h3>
        <p className="text-sm text-white/85">{banner.route}</p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/85">
          <span className="flex items-center gap-1.5">
            <BedDouble size={14} />
            {formatDuration(banner.nights, banner.days)}
          </span>
          <span className="flex items-center gap-1.5">
            <Globe size={14} />
            {banner.country.name}
          </span>
          <span className="flex items-center gap-1.5">
            <Building2 size={14} />
            {cities} {cities === 1 ? "City" : "Cities"}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3 pt-1">
          <div>
            <span className="text-[11px] font-medium text-white/70">
              Starting from
            </span>
            <p className="font-display text-xl font-bold text-white sm:text-2xl">
              <Price amount={banner.price} currency={banner.currency} />
            </p>
            <span className="text-[11px] text-white/70">
              Per Person on Twin Sharing
            </span>
          </div>

          {banners.length > 1 && (
            <div className="flex items-center gap-1.5 pb-1">
              {banners.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === safeIndex ? "w-5 bg-brand-gold" : "w-1.5 bg-white/40"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
