import { enquiryStats } from "@/data/admin";
import { getIcon } from "@/lib/icons";
import type { StatTone } from "@/types/admin";

const toneStyles: Record<StatTone, string> = {
  green: "bg-emerald-50 text-emerald-600",
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-violet-50 text-violet-600",
  orange: "bg-amber-50 text-amber-600",
  red: "bg-red-50 text-red-600",
};

const TrendingUp = getIcon("TrendingUp");
const TrendingDown = getIcon("TrendingDown");

export default function EnquiriesOverview() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Enquiries Overview
        </h2>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-400"
        >
          This Week
        </button>
      </div>

      <ul className="mt-4 flex flex-1 flex-col justify-between gap-3">
        {enquiryStats.map((item) => {
          const Icon = getIcon(item.icon);
          const positive = item.direction === "up";
          const Trend = positive ? TrendingUp : TrendingDown;
          return (
            <li key={item.id} className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneStyles[item.tone]}`}
              >
                <Icon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-700">
                  {item.label}
                </p>
                <span
                  className={`flex items-center gap-1 text-xs font-semibold ${
                    positive ? "text-emerald-600" : "text-red-500"
                  }`}
                >
                  <Trend size={13} />
                  {item.change}
                </span>
              </div>
              <span className="font-sans text-lg font-bold text-slate-900">
                {item.count}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
