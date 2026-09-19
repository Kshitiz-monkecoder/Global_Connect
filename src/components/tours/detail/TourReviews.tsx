"use client";

import { useState } from "react";
import Image from "next/image";
import { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export default function TourReviews({ detail }: { detail: TourDetail }) {
  const [index, setIndex] = useState(0);
  const reviews = detail.reviews;
  const review = reviews[index];

  const goPrev = () =>
    setIndex((i) => (i - 1 + reviews.length) % reviews.length);
  const goNext = () => setIndex((i) => (i + 1) % reviews.length);

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            What Our Travelers Say
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold text-ink">
              {detail.reviewSummary.rating}/5
            </span>
            <span className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={14}
                  className="fill-brand-gold text-brand-gold"
                />
              ))}
            </span>
            <span className="text-body">
              ({detail.reviewSummary.reviewCount})
            </span>
          </div>
        </div>

        <button
          type="button"
          className="flex items-center gap-1 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark"
        >
          View All Reviews
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
            <Image
              src={review.avatar}
              alt={review.name}
              fill
              sizes="48px"
              className="object-cover"
            />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-sm font-bold text-ink">{review.name}</h3>
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <Star size={12} className="fill-emerald-600 text-emerald-600" />
                {review.rating}/5
              </span>
              <span className="text-xs text-body">{review.date}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-body">
              &ldquo;{review.text}&rdquo;
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <div className="flex items-center gap-1.5">
            {reviews.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Go to review ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-5 bg-tours-purple" : "w-1.5 bg-line"
                }`}
              />
            ))}
          </div>

          {reviews.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous review"
                onClick={goPrev}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-body transition-colors hover:bg-cream"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next review"
                onClick={goNext}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-body transition-colors hover:bg-cream"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
