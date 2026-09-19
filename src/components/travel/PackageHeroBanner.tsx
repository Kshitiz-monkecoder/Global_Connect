"use client";

import { useState } from "react";
import Image from "next/image";
import { FeaturedPackageBanner } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");
const BedDouble = getIcon("BedDouble");
const Globe = getIcon("Globe");
const Building2 = getIcon("Building2");

export default function PackageHeroBanner({
  banners,
}: {
  banners: FeaturedPackageBanner[];
}) {
  const [index, setIndex] = useState(0);
  const banner = banners[index];

  const goPrev = () => setIndex((i) => (i - 1 + banners.length) % banners.length);
  const goNext = () => setIndex((i) => (i + 1) % banners.length);

  return (
    <div className="relative h-[280px] w-full overflow-hidden rounded-2xl shadow-lg sm:h-[320px] lg:h-[360px]">
      <Image
        key={banner.image}
        src={banner.image}
        alt={banner.title}
        fill
        sizes="(max-width: 1024px) 100vw, 700px"
        priority
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/10" />

      <span className="absolute left-4 top-4 rounded-md bg-rose-600 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white shadow">
        Bestseller
      </span>

      <span className="absolute left-4 top-12 flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
        <Star size={13} className="fill-brand-gold text-brand-gold" />
        {banner.rating}/5
        <span className="font-normal text-white/75">({banner.reviewCount})</span>
      </span>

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
            {banner.duration}
          </span>
          <span className="flex items-center gap-1.5">
            <Globe size={14} />
            {banner.countries} Countries
          </span>
          <span className="flex items-center gap-1.5">
            <Building2 size={14} />
            {banner.cities}+ Cities
          </span>
        </div>

        <div className="flex items-end justify-between gap-3 pt-1">
          <div>
            <span className="text-[11px] font-medium text-white/70">Starting from</span>
            <p className="font-display text-xl font-bold text-white sm:text-2xl">
              &#8377;{banner.price}
            </p>
            <span className="text-[11px] text-white/70">Per Person on Twin Sharing</span>
          </div>

          {banners.length > 1 && (
            <div className="flex items-center gap-1.5 pb-1">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-5 bg-brand-gold" : "w-1.5 bg-white/40"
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
