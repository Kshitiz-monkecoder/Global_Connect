"use client";

import { useState } from "react";
import UserAvatar from "@/components/auth/UserAvatar";
import type { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export default function TourReviews({ detail }: { detail: TourDetail }) {
  const [index, setIndex] = useState(0);

  if (detail.reviews.length === 0) {
    return (
      <section>
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
          What Our Travelers Say
        </h2>
        <p className="mt-3 text-sm text-body">
          No reviews yet — be the first after your trip
        </p>
      </section>
    );
  }

  const reviews = detail.reviews;
  const safeIndex = Math.min(index, reviews.length - 1);
  const review = reviews[safeIndex];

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
              {detail.reviewSummary.rating.toFixed(1)}/5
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
              ({detail.reviewSummary.reviewCount}{" "}
              {detail.reviewSummary.reviewCount === 1
                ? "review"
                : "reviews"}
              )
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex items-start gap-4">
          <UserAvatar
            name={review.name}
            email={null}
            src={review.avatar}
            size={48}
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-sm font-bold text-ink">{review.name}</h3>
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <Star size={12} className="fill-emerald-600 text-emerald-600" />
                {review.rating}/5
              </span>
              <span className="text-xs text-body">{review.date}</span>
            </div>
            {review.title && (
              <h4 className="mt-2 text-sm font-semibold text-ink">
                {review.title}
              </h4>
            )}
            <p className="mt-2 text-sm leading-relaxed text-body">
              &ldquo;{review.text}&rdquo;
            </p>
          </div>
        </div>

        {reviews.length > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <div className="flex items-center gap-1.5">
              {reviews.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Go to review ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === safeIndex ? "w-5 bg-tours-purple" : "w-1.5 bg-line"
                  }`}
                />
              ))}
            </div>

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
          </div>
        )}
      </div>
    </section>
  );
}
