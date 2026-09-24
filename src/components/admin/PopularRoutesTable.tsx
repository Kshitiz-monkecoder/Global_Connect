import { popularRoutes } from "@/data/admin";
import { getIcon } from "@/lib/icons";

const TrendingUp = getIcon("TrendingUp");
const TrendingDown = getIcon("TrendingDown");

export default function PopularRoutesTable() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Popular Routes
        </h2>
        <span
          title="Coming soon"
          className="cursor-not-allowed text-sm font-semibold text-slate-300"
        >
          View All
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-slate-400">
              <th className="pb-2 font-semibold">Route</th>
              <th className="pb-2 text-right font-semibold">Transfers</th>
              <th className="pb-2 pl-3 text-right font-semibold">Revenue</th>
              <th className="pb-2 pl-3 text-right font-semibold">Trend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {popularRoutes.map((row) => {
              const positive = row.direction === "up";
              const Trend = positive ? TrendingUp : TrendingDown;
              const RouteIcon = getIcon(row.icon);
              return (
                <tr key={row.route}>
                  <td className="py-3 pr-3">
                    <span className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                        <RouteIcon size={15} />
                      </span>
                      <span className="font-medium text-slate-800">
                        {row.route}
                      </span>
                    </span>
                  </td>
                  <td className="py-3 text-right font-semibold text-slate-900">
                    {row.transfers}
                  </td>
                  <td className="py-3 pl-3 text-right font-semibold text-slate-900">
                    {row.revenue}
                  </td>
                  <td
                    className={`py-3 pl-3 text-right text-xs font-semibold ${
                      positive ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Trend size={13} />
                      {row.change}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
