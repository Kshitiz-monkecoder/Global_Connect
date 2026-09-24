import { recentRefunds } from "@/data/admin";

export default function RecentRefundsCard() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Recent Refunds
        </h2>
        <span
          title="Coming soon"
          className="cursor-not-allowed text-sm font-semibold text-slate-300"
        >
          View All
        </span>
      </div>

      <ul className="mt-3 flex flex-col divide-y divide-slate-100">
        {recentRefunds.map((refund) => (
          <li
            key={refund.id}
            className="flex items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {refund.id}
              </p>
              <p className="truncate text-xs text-slate-500">
                {refund.date} &middot; {refund.method}
              </p>
            </div>
            <span className="shrink-0 text-sm font-semibold text-slate-900">
              {refund.amount}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
