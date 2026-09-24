import type { ReviewSentiment } from "@/types/admin";

const styles: Record<ReviewSentiment, string> = {
  Positive: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Neutral: "bg-amber-50 text-amber-700 ring-amber-200",
  Negative: "bg-red-50 text-red-700 ring-red-200",
};

const dots: Record<ReviewSentiment, string> = {
  Positive: "bg-emerald-500",
  Neutral: "bg-amber-500",
  Negative: "bg-red-500",
};

export default function ReviewSentimentBadge({
  sentiment,
}: {
  sentiment: ReviewSentiment;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${styles[sentiment]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[sentiment]}`} />
      {sentiment}
    </span>
  );
}
