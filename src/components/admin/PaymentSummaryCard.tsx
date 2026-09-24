import { paymentSummary } from "@/data/admin";
import { getIcon } from "@/lib/icons";

const TrendingUp = getIcon("TrendingUp");
const TrendingDown = getIcon("TrendingDown");

export default function PaymentSummaryCard() {
  const positive = paymentSummary.direction === "up";
  const Trend = positive ? TrendingUp : TrendingDown;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-sans text-base font-bold text-slate-900">
        Payment Summary
      </h2>

      <p className="mt-3 font-sans text-2xl font-bold text-slate-900">
        {paymentSummary.totalCollected}
      </p>
      <p className="text-xs text-slate-500">Total Collected</p>

      <p
        className={`mt-2 flex items-center gap-1 text-xs font-semibold ${
          positive ? "text-emerald-600" : "text-red-500"
        }`}
      >
        <Trend size={13} />
        {paymentSummary.change}
        <span className="font-normal text-slate-400">vs last week</span>
      </p>

      <ul className="mt-4 flex flex-col divide-y divide-slate-100 border-t border-slate-100">
        {paymentSummary.breakdown.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between py-2.5 text-sm"
          >
            <span className="text-slate-500">{row.label}</span>
            <span className="font-semibold text-slate-900">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
