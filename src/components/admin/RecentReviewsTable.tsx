import ReviewSentimentBadge from "@/components/admin/ReviewSentimentBadge";
import StarRating from "@/components/admin/StarRating";
import UserAvatar from "@/components/auth/UserAvatar";
import { recentReviews } from "@/data/admin";

export default function RecentReviewsTable() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Recent Reviews
        </h2>
        <span
          title="Coming soon"
          className="cursor-not-allowed text-sm font-semibold text-slate-300"
        >
          View All
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Package</th>
              <th className="px-4 py-3 font-semibold">Rating</th>
              <th className="px-4 py-3 font-semibold">Review</th>
              <th className="px-5 py-3 font-semibold">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {recentReviews.map((review) => (
              <tr
                key={`${review.customer}-${review.date}`}
                className="transition-colors hover:bg-slate-50/70"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={review.customer} size={34} />
                    <span className="font-medium text-slate-900">
                      {review.customer}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-4 text-slate-600">
                  {review.packageName}
                </td>
                <td className="whitespace-nowrap px-4 py-4">
                  <StarRating rating={review.rating} />
                </td>
                <td className="px-4 py-4">
                  <p className="max-w-[16rem] text-slate-700">{review.text}</p>
                  <span className="mt-1.5 inline-block">
                    <ReviewSentimentBadge sentiment={review.sentiment} />
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                  {review.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
