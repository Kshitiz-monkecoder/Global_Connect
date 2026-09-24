import DonutChart from "@/components/admin/charts/DonutChart";
import { refundReasons } from "@/data/admin";

export default function TopRefundReasonsCard() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-sans text-base font-bold text-slate-900">
        Top Refund Reasons
      </h2>

      <div className="mt-3 flex flex-col items-center gap-4">
        <DonutChart
          slices={refundReasons.map((reason) => ({
            label: reason.label,
            value: reason.percent,
            color: reason.color,
          }))}
          centerValue="32"
          centerLabel="Refunds"
        />

        <ul className="flex w-full flex-col gap-2">
          {refundReasons.map((reason) => (
            <li key={reason.label} className="flex items-center gap-2.5 text-sm">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: reason.color }}
              />
              <span className="flex-1 text-slate-600">{reason.label}</span>
              <span className="font-semibold text-slate-900">
                {reason.percent}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
