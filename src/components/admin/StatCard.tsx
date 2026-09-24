import Sparkline from "@/components/admin/charts/Sparkline";
import { getIcon } from "@/lib/icons";
import type { AdminStat, StatTone } from "@/types/admin";

const toneStyles: Record<StatTone, { chip: string; line: string }> = {
  green: { chip: "bg-emerald-50 text-emerald-600", line: "#22c55e" },
  blue: { chip: "bg-blue-50 text-blue-600", line: "#3b82f6" },
  purple: { chip: "bg-violet-50 text-violet-600", line: "#8b5cf6" },
  orange: { chip: "bg-amber-50 text-amber-600", line: "#f59e0b" },
  red: { chip: "bg-red-50 text-red-600", line: "#ef4444" },
};

const TrendingUp = getIcon("TrendingUp");
const TrendingDown = getIcon("TrendingDown");

const trendToneStyles = {
  green: "text-emerald-600",
  orange: "text-amber-600",
  red: "text-red-500",
} as const;

export default function StatCard({ stat }: { stat: AdminStat }) {
  const Icon = getIcon(stat.icon);
  const tone = toneStyles[stat.tone];
  const positive = stat.direction === "up";
  const Trend = positive ? TrendingUp : TrendingDown;
  const trendTone = stat.trendTone ?? (positive ? "green" : "red");

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{stat.label}</p>
          <p className="mt-1.5 font-sans text-2xl font-bold text-slate-900">
            {stat.value}
          </p>
        </div>
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone.chip}`}
        >
          <Icon size={20} />
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        <span
          className={`flex items-center gap-1 text-xs font-semibold ${trendToneStyles[trendTone]}`}
        >
          <Trend size={14} />
          {stat.change}
        </span>
        <span className="text-xs text-slate-400">vs last week</span>
      </div>

      <div className="mt-3">
        <Sparkline data={stat.spark} color={tone.line} />
      </div>
    </div>
  );
}
