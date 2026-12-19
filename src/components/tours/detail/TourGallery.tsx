"use client";

import { useState } from "react";
import Image from "next/image";
import GalleryLightboxModal from "@/components/tours/detail/GalleryLightboxModal";
import type { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");

export default function TourGallery({ detail }: { detail: TourDetail }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  if (detail.gallery.length === 0) return null;

  return (
    <section id="trip-gallery">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
          Trip Gallery
        </h2>
        <button
          type="button"
          onClick={() => {
            setIndex(0);
            setOpen(true);
          }}
          className="flex items-center gap-1 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark"
        >
          View All
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {detail.gallery.map((image, imageIndex) => (
          <button
            key={`${image}-${imageIndex}`}
            type="button"
            aria-label={`Open gallery image ${imageIndex + 1}`}
            onClick={() => {
              setIndex(imageIndex);
              setOpen(true);
            }}
            className="relative aspect-[4/3] overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tours-purple"
          >
            <Image
              src={image}
              alt={`${detail.title} gallery photo ${imageIndex + 1}`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
              className="object-cover transition-transform duration-300 hover:scale-105"
            />
          </button>
        ))}
      </div>

      <GalleryLightboxModal
        open={open}
        images={detail.gallery}
        title={detail.title}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setOpen(false)}
      />
    </section>
  );
}
