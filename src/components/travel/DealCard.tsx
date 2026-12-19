"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Price from "@/components/currency/Price";
import type { OfferView } from "@/types/catalog";
import { getIcon } from "@/lib/icons";

const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export default function DealCard({ deals }: { deals: OfferView[] }) {
  const [index, setIndex] = useState(0);

  if (deals.length === 0) return null;

  const safeIndex = Math.min(index, deals.length - 1);
  const deal = deals[safeIndex];

  const goPrev = () =>
    setIndex((i) => (i - 1 + deals.length) % deals.length);
  const goNext = () => setIndex((i) => (i + 1) % deals.length);
  const original =
    deal.price !== null &&
    deal.originalPrice !== null &&
    deal.originalPrice > deal.price
      ? deal.originalPrice
      : null;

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
        {deal.badge && (
          <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold-light">
            {deal.badge}
          </span>
        )}
        <h3 className="font-display text-3xl font-bold leading-tight">
          {deal.title}
        </h3>
        {deal.subtitle && (
          <p className="text-sm text-white/80">{deal.subtitle}</p>
        )}

        {deal.route && (
          <div className="mt-1 rounded-xl bg-black/30 px-4 py-3 text-xs leading-relaxed text-white/85">
            <span className="font-semibold uppercase tracking-wide text-white">
              Route:
            </span>{" "}
            {deal.route}
          </div>
        )}

        <div className="flex items-end justify-between gap-3 pt-1">
          {deal.price !== null ? (
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
                Starting From
              </span>
              <div className="flex flex-wrap items-baseline gap-2">
                <Price
                  amount={deal.price}
                  currency={deal.currency}
                  className="font-display text-2xl font-bold text-brand-gold-light"
                />
                {original !== null && (
                  <Price
                    amount={original}
                    currency={deal.currency}
                    className="text-xs font-medium text-white/60 line-through"
                  />
                )}
              </div>
              <span className="text-xs font-medium text-white/70">
                /pax
              </span>
            </div>
          ) : (
            <span />
          )}
          {deal.duration && (
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
              {deal.duration}
            </span>
          )}
        </div>

        <Link
          href={deal.href}
          className="mt-2 flex items-center justify-center rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
        >
          View details
        </Link>

        {deals.length > 1 && (
          <div className="mt-1 flex items-center justify-center gap-1.5">
            {deals.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIndex ? "w-5 bg-brand-gold" : "w-1.5 bg-white/30"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
