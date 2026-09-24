import Image from "next/image";
import { topTransferPackages } from "@/data/admin";

export default function TopTransferPackagesTable() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Top Transfer Packages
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
              <th className="pb-2 font-semibold">Package</th>
              <th className="pb-2 text-right font-semibold">Transfers</th>
              <th className="pb-2 pl-3 text-right font-semibold">Revenue</th>
              <th className="pb-2 pl-3 text-right font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {topTransferPackages.map((row) => (
              <tr key={row.name}>
                <td className="py-3 pr-3">
                  <span className="flex items-center gap-3">
                    <Image
                      src={row.image}
                      alt=""
                      width={36}
                      height={36}
                      className="h-9 w-9 shrink-0 rounded-lg object-cover"
                    />
                    <span className="font-medium text-slate-800">
                      {row.name}
                    </span>
                  </span>
                </td>
                <td className="py-3 text-right font-semibold text-slate-900">
                  {row.transfers}
                </td>
                <td className="py-3 pl-3 text-right font-semibold text-slate-900">
                  {row.revenue}
                </td>
                <td className="py-3 pl-3 text-right">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
