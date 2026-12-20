import Sparkline from "@/components/admin/charts/Sparkline";
import { getIcon } from "@/lib/icons";
import type { DashboardCard } from "@/types/admin-dashboard";

const toneStyles = {
  green: { chip: "bg-emerald-50 text-emerald-600", line: "#22c55e" },
  blue: { chip: "bg-blue-50 text-blue-600", line: "#3b82f6" },
  purple: { chip: "bg-violet-50 text-violet-600", line: "#8b5cf6" },
  orange: { chip: "bg-amber-50 text-amber-600", line: "#f59e0b" },
  red: { chip: "bg-red-50 text-red-600", line: "#ef4444" },
} as const;

const TrendingUp = getIcon("TrendingUp");
const TrendingDown = getIcon("TrendingDown");

export default function DashboardStatCard({ card }: { card: DashboardCard }) {
  const Icon = getIcon(card.icon);
  const tone = toneStyles[card.tone];
  const Trend = card.direction === "down" ? TrendingDown : TrendingUp;
  const changeColor =
    card.direction === "up"
      ? "text-emerald-600"
      : card.direction === "down"
        ? "text-red-500"
        : "text-slate-500";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{card.label}</p>
          <p className="mt-1.5 truncate font-sans text-2xl font-bold text-slate-900">
            {card.value}
          </p>
        </div>
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone.chip}`}
        >
          <Icon size={20} />
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        <span className={`flex items-center gap-1 text-xs font-semibold ${changeColor}`}>
          <Trend size={14} />
          {card.change}
        </span>
        <span className="text-xs text-slate-400">vs previous period</span>
      </div>

      {card.spark.length > 1 && (
        <div className="mt-3">
          <Sparkline data={card.spark} color={tone.line} />
        </div>
      )}
    </div>
  );
}
