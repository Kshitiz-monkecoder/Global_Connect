"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Price from "@/components/currency/Price";
import { formatDuration } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import type { TripCardView } from "@/types/catalog";
import type { PackageCardData, TourInclusion } from "@/types/travel";

const Heart = getIcon("Heart");
const Star = getIcon("Star");

const BADGE_ACCENTS: Record<string, string> = {
  Bestseller: "#1f9254",
  Popular: "#673beb",
  New: "#dc2626",
  "Value Deal": "#e07b39",
};

function TripPackageCard({ trip }: { trip: TripCardView }) {
  const [saved, setSaved] = useState(false);
  const duration = formatDuration(trip.nights, trip.days);
  const original =
    trip.originalPrice !== null && trip.originalPrice > trip.price
      ? trip.originalPrice
      : null;
  const discountPercent =
    original !== null
      ? Math.round(((original - trip.price) / original) * 100)
      : 0;
  const badgeAccent = trip.badge
    ? (BADGE_ACCENTS[trip.badge] ?? "#123322")
    : null;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lg">
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          src={trip.heroImage}
          alt={trip.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
          className="object-cover"
        />

        {trip.badge && badgeAccent && (
          <span
            className="absolute left-3 top-3 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow"
            style={{ backgroundColor: badgeAccent }}
          >
            {trip.badge}
          </span>
        )}

        <button
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => setSaved((value) => !value)}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
        >
          <Heart
            size={15}
            className={
              saved ? "fill-brand-gold-dark text-brand-gold-dark" : "text-ink"
            }
          />
        </button>

        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-ink shadow">
          {duration}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <h3 className="font-display text-base font-semibold leading-snug text-ink">
            {trip.title}
          </h3>
          <p className="mt-0.5 text-xs text-body">{trip.route}</p>
        </div>

        {trip.reviewCount > 0 ? (
          <div className="flex items-center gap-1.5 text-xs">
            <Star size={14} className="fill-brand-gold text-brand-gold" />
            <span className="font-semibold text-ink">
              {trip.ratingAvg.toFixed(1)}/5
            </span>
            <span className="text-body">
              ({trip.reviewCount}{" "}
              {trip.reviewCount === 1 ? "review" : "reviews"})
            </span>
          </div>
        ) : (
          <div>
            <span className="inline-flex items-center rounded-full bg-brand-gold/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand-gold-dark">
              New
            </span>
          </div>
        )}

        <div>
          <span className="block text-[11px] font-medium text-body">
            Starting from
          </span>
          <div className="flex flex-wrap items-baseline gap-2">
            <Price
              amount={trip.price}
              currency={trip.currency}
              className="font-display text-lg font-bold text-brand-dark"
            />
            {original !== null && (
              <Price
                amount={original}
                currency={trip.currency}
                className="text-xs text-body line-through"
              />
            )}
            {discountPercent > 0 && (
              <span className="text-xs font-semibold text-emerald-600">
                {discountPercent}% OFF
              </span>
            )}
          </div>
          <span className="block text-[11px] text-body">
            Per Person on Twin Sharing
          </span>
        </div>

        <Link
          href={`/tours/${trip.slug}`}
          className="mt-auto flex items-center justify-center rounded-xl border border-brand-dark/25 px-4 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-dark hover:text-white"
        >
          View Details
        </Link>
      </div>
    </div>
  );
}

function LegacyPackageCard({
  pkg,
  href = `/tours/${pkg.id}`,
  badge,
  inclusions,
}: {
  pkg: PackageCardData;
  href?: string;
  badge?: { label: string; accent: string };
  inclusions?: TourInclusion[];
}) {
  const [saved, setSaved] = useState(false);

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lg">
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          src={pkg.image}
          alt={pkg.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
          className="object-cover"
        />

        {badge ? (
          <span
            className="absolute left-3 top-3 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow"
            style={{ backgroundColor: badge.accent }}
          >
            {badge.label}
          </span>
        ) : (
          <span className="absolute left-3 top-3 rounded-md bg-brand-dark px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-gold-light shadow">
            Bestseller
          </span>
        )}

        <button
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => setSaved((v) => !v)}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
        >
          <Heart
            size={15}
            className={
              saved ? "fill-brand-gold-dark text-brand-gold-dark" : "text-ink"
            }
          />
        </button>

        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-ink shadow">
          {pkg.duration}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <h3 className="font-display text-base font-semibold leading-snug text-ink">
            {pkg.title}
          </h3>
          <p className="mt-0.5 text-xs text-body">{pkg.route}</p>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <Star size={14} className="fill-brand-gold text-brand-gold" />
          <span className="font-semibold text-ink">{pkg.rating}/5</span>
          <span className="text-body">({pkg.reviewCount})</span>
        </div>

        {inclusions && inclusions.length > 0 && (
          <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-line pt-2.5">
            {inclusions.map((item) => {
              const Icon = getIcon(item.icon);
              return (
                <li
                  key={item.label}
                  className="flex items-center gap-1.5 text-[11px] text-body"
                >
                  <Icon size={14} className="shrink-0 text-brand-dark" />
                  {item.label}
                </li>
              );
            })}
          </ul>
        )}

        <div>
          <span className="block text-[11px] font-medium text-body">
            Starting from
          </span>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-display text-lg font-bold text-brand-dark">
              &#8377;{pkg.price}
            </span>
            <span className="text-xs text-body line-through">
              &#8377;{pkg.originalPrice}
            </span>
            <span className="text-xs font-semibold text-emerald-600">
              {pkg.discountPercent}% OFF
            </span>
          </div>
          <span className="block text-[11px] text-body">
            Per Person on Twin Sharing
          </span>
        </div>

        <Link
          href={href}
          className="mt-auto flex items-center justify-center rounded-xl border border-brand-dark/25 px-4 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-dark hover:text-white"
        >
          View Details
        </Link>
      </div>
    </div>
  );
}

export default function PackageCard(
  props:
    | { trip: TripCardView }
    | {
        pkg: PackageCardData;
        href?: string;
        badge?: { label: string; accent: string };
        inclusions?: TourInclusion[];
      }
) {
  if ("trip" in props) {
    return <TripPackageCard trip={props.trip} />;
  }
  return <LegacyPackageCard {...props} />;
}
