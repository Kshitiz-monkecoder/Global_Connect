import { userActivity } from "@/data/admin";
import { getIcon } from "@/lib/icons";

const TrendingUp = getIcon("TrendingUp");
const TrendingDown = getIcon("TrendingDown");

export default function UserActivityPanel() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          User Activity
        </h2>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-400"
        >
          This Week
        </button>
      </div>

      <ul className="mt-4 flex flex-1 flex-col justify-between">
        {userActivity.map((item) => {
          const positive = item.direction === "up";
          const Trend = positive ? TrendingUp : TrendingDown;
          return (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0 last:pb-0"
            >
              <span className="text-sm text-slate-600">{item.label}</span>
              <span className="flex items-center gap-3">
                <span className="font-sans text-sm font-bold text-slate-900">
                  {item.value}
                </span>
                <span
                  className={`flex items-center gap-1 text-xs font-semibold ${
                    positive ? "text-emerald-600" : "text-red-500"
                  }`}
                >
                  <Trend size={13} />
                  {item.change}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
