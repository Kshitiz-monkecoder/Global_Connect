"use client";

import { useState } from "react";
import Image from "next/image";
import HotelStatusBadge from "@/components/admin/HotelStatusBadge";
import HotelTypeBadge from "@/components/admin/HotelTypeBadge";
import { getIcon } from "@/lib/icons";
import type { AdminHotel } from "@/types/admin";

const Heart = getIcon("Heart");
const MapPin = getIcon("MapPin");
const Star = getIcon("Star");

export default function HotelCard({ hotel }: { hotel: AdminHotel }) {
  const [saved, setSaved] = useState(false);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative h-40 w-full overflow-hidden">
        <Image
          src={hotel.image}
          alt={hotel.name}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <span className="absolute left-3 top-3">
          <HotelTypeBadge type={hotel.type} />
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
        <h3 className="truncate font-sans text-sm font-bold text-slate-900">
          {hotel.name}
        </h3>

        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin size={13} className="text-brand-gold-dark" />
          {hotel.location}
        </p>

        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
          <Star size={13} className="fill-brand-gold text-brand-gold" />
          <span className="font-semibold text-slate-900">
            {hotel.rating.toFixed(1)}
          </span>
          <span className="text-slate-400">({hotel.reviews} reviews)</span>
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="text-slate-900">
            <span className="font-sans text-base font-bold">{hotel.price}</span>
            <span className="text-xs text-slate-400"> / night</span>
          </p>
          <HotelStatusBadge status={hotel.status} />
        </div>
      </div>
    </div>
  );
}
