"use client";

import { useState } from "react";
import Image from "next/image";
import { FeaturedDeal } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export default function DealCard({ deals }: { deals: FeaturedDeal[] }) {
  const [index, setIndex] = useState(0);
  const deal = deals[index];

  const goPrev = () => setIndex((i) => (i - 1 + deals.length) % deals.length);
  const goNext = () => setIndex((i) => (i + 1) % deals.length);

  return (
    <div className="relative flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl bg-brand-dark text-white shadow-lg">
      <Image
        key={deal.image}
        src={deal.image}
        alt={deal.title}
        fill
        sizes="(max-width: 1024px) 100vw, 380px"
        className="object-cover opacity-80 transition-opacity duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/50 to-transparent" />

      {deals.length > 1 && (
        <div className="relative z-20 flex shrink-0 items-center justify-between px-4 pt-4">
          <button
            type="button"
            aria-label="Previous deal"
            onClick={goPrev}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Next deal"
            onClick={goNext}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <div className="relative z-10 mt-auto flex flex-col gap-3 p-6 pt-4">
        <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold-light">
          {deal.badge}
        </span>
        <h3 className="font-display text-3xl font-bold leading-tight">
          {deal.title}
        </h3>
        <p className="text-sm text-white/80">{deal.subtitle}</p>

        <div className="mt-1 rounded-xl bg-black/30 px-4 py-3 text-xs leading-relaxed text-white/85">
          <span className="font-semibold uppercase tracking-wide text-white">
            Departure Dates:
          </span>{" "}
          {deal.departureDates}
        </div>

        <div className="flex items-end justify-between gap-3 pt-1">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
              Starting From
            </span>
            <p className="font-display text-2xl font-bold text-brand-gold-light">
              &#8377;{deal.price}
              <span className="ml-1 text-xs font-medium text-white/70">/pax</span>
            </p>
          </div>
          <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
            {deal.duration}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/15 pt-3">
          {deal.amenities.map((a) => {
            const Icon = getIcon(a.icon);
            return (
              <span
                key={a.label}
                className="flex flex-col items-center gap-1 text-[10px] text-white/70"
              >
                <Icon size={16} />
                {a.label}
              </span>
            );
          })}
        </div>

        {deals.length > 1 && (
          <div className="mt-1 flex items-center justify-center gap-1.5">
            {deals.map((d, i) => (
              <button
                key={d.title}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-5 bg-brand-gold" : "w-1.5 bg-white/30"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
