import Image from "next/image";
import FlagIcon from "@/components/admin/FlagIcon";
import type { PerformanceRow } from "@/types/admin";

interface RankedTableProps {
  title: string;
  columnLabel: string;
  rows: PerformanceRow[];
  /** When set, the Bookings column renders a progress bar scaled to this value. */
  barMax?: number;
}

/** Compact ranked table (Top Destinations / Top Selling Packages). */
export default function RankedTable({
  title,
  columnLabel,
  rows,
  barMax,
}: RankedTableProps) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          {title}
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
              <th className="pb-2 font-semibold">{columnLabel}</th>
              <th
                className={`pb-2 font-semibold ${barMax ? "w-[42%]" : "text-right"}`}
              >
                Bookings
              </th>
              <th className="pb-2 pl-4 text-right font-semibold">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.name}>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    {row.image ? (
                      <Image
                        src={row.image}
                        alt=""
                        width={36}
                        height={36}
                        className="h-9 w-9 shrink-0 rounded-lg object-cover"
                      />
                    ) : row.flag ? (
                      <FlagIcon code={row.flag} />
                    ) : null}
                    <span className="font-medium text-slate-800">
                      {row.name}
                    </span>
                  </div>
                </td>

                <td className="py-3">
                  {barMax ? (
                    <div className="flex items-center gap-3">
                      <span className="w-9 shrink-0 text-right font-semibold text-slate-900">
                        {row.bookings}
                      </span>
                      <span className="h-1.5 w-full max-w-[8rem] overflow-hidden rounded-full bg-slate-100">
                        <span
                          className="block h-full rounded-full bg-emerald-500"
                          style={{
                            width: `${Math.min(100, (row.bookings / barMax) * 100)}%`,
                          }}
                        />
                      </span>
                    </div>
                  ) : (
                    <span className="block text-right font-semibold text-slate-900">
                      {row.bookings}
                    </span>
                  )}
                </td>

                <td className="py-3 pl-4 text-right font-semibold text-slate-900">
                  {row.revenue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
