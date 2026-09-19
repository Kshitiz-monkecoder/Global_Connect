"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Experience } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Heart = getIcon("Heart");
const Star = getIcon("Star");
const MapPin = getIcon("MapPin");
const Clock = getIcon("Clock");

export default function ExperienceCard({
  experience,
  accent,
  href = "/tours",
}: {
  experience: Experience;
  accent: string;
  href?: string;
}) {
  const [saved, setSaved] = useState(false);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lg">
      <div className="relative aspect-[4/5] w-full overflow-hidden">
        <Image
          src={experience.image}
          alt={experience.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

        <span
          style={{ backgroundColor: accent }}
          className="absolute left-3 top-3 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow"
        >
          {experience.type}
        </span>

        <button
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => setSaved((v) => !v)}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
        >
          <Heart
            size={15}
            className={saved ? "fill-brand-gold-dark text-brand-gold-dark" : "text-ink"}
          />
        </button>

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3">
          <span className="flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow">
            <Star size={12} className="fill-brand-gold text-brand-gold" />
            {experience.rating}
            <span className="font-normal text-body">({experience.reviewCount})</span>
          </span>
          <span className="flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            <Clock size={12} />
            {experience.duration}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h3 className="font-display text-base font-semibold leading-snug text-ink">
          {experience.title}
        </h3>
        <p className="flex items-center gap-1 text-xs text-body">
          <MapPin size={12} className="shrink-0" />
          {experience.destination}
        </p>

        <div className="mt-auto flex flex-col gap-2.5 pt-1">
          <div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="font-display text-lg font-bold text-brand-dark">
                &#8377;{experience.price}
              </span>
              <span className="text-xs text-body line-through">
                &#8377;{experience.originalPrice}
              </span>
              <span className="text-xs font-semibold text-emerald-600">
                {experience.discountPercent}% OFF
              </span>
            </div>
            <span className="block text-[11px] text-body">
              Per Person &middot; {experience.groupSize}
            </span>
          </div>

          <Link
            href={href}
            className="flex items-center justify-center rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
