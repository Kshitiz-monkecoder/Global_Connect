import { topEnquiredPackages } from "@/data/admin";

export default function TopEnquiredPackagesTable() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Top Enquired Packages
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
              <th className="pb-2 text-right font-semibold">Enquiries</th>
              <th className="pb-2 pl-4 text-right font-semibold">
                Conversion Rate
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {topEnquiredPackages.map((row) => (
              <tr key={row.name}>
                <td className="py-3 pr-4 font-medium text-slate-800">
                  {row.name}
                </td>
                <td className="py-3 text-right font-semibold text-slate-900">
                  {row.enquiries}
                </td>
                <td className="py-3 pl-4 text-right font-semibold text-slate-900">
                  {row.conversion}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
