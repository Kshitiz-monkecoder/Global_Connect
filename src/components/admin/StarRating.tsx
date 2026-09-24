import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");

export default function StarRating({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          size={13}
          className={
            index < rating ? "fill-brand-gold text-brand-gold" : "text-slate-300"
          }
        />
      ))}
    </span>
  );
}
