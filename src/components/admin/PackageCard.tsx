"use client";

import { useState } from "react";
import Image from "next/image";
import { getIcon } from "@/lib/icons";
import type { AdminPackage } from "@/types/admin";

const Heart = getIcon("Heart");
const MapPin = getIcon("MapPin");
const Star = getIcon("Star");
const Calendar = getIcon("Calendar");
const Briefcase = getIcon("Briefcase");

export default function PackageCard({ pkg }: { pkg: AdminPackage }) {
  const [saved, setSaved] = useState(false);
  const active = pkg.status === "Active";

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden">
        <Image
          src={pkg.image}
          alt={pkg.title}
          fill
          sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
          {pkg.category}
        </span>
        <button
          type="button"
          onClick={() => setSaved((value) => !value)}
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={saved}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-600 backdrop-blur transition-colors hover:text-red-500"
        >
          <Heart
            size={15}
            className={saved ? "fill-red-500 text-red-500" : undefined}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-sans text-base font-bold text-slate-900">
          {pkg.title}
        </h3>

        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin size={13} className="shrink-0 text-brand-gold-dark" />
          {pkg.destination}
        </p>

        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <Calendar size={13} className="shrink-0 text-slate-400" />
          {pkg.duration}
        </p>

        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <Briefcase size={13} className="shrink-0 text-slate-400" />
          {pkg.inclusions}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-sans text-lg font-bold text-slate-900">
              {pkg.price}
            </span>
            <span className="text-xs text-slate-400 line-through">
              {pkg.originalPrice}
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
              active
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                active ? "bg-emerald-500" : "bg-slate-400"
              }`}
            />
            {pkg.status}
          </span>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
          <Star size={13} className="shrink-0 fill-brand-gold text-brand-gold" />
          <span className="font-semibold text-slate-900">
            {pkg.rating.toFixed(1)}
          </span>
          <span className="text-slate-400">({pkg.reviews} reviews)</span>
        </p>
      </div>
    </div>
  );
}
