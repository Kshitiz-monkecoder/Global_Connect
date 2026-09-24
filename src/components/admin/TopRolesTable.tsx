import { topRoles } from "@/data/admin";

export default function TopRolesTable() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Top Roles by Users
        </h2>
        <span
          title="Coming soon"
          className="cursor-not-allowed text-sm font-semibold text-slate-300"
        >
          View All
        </span>
      </div>

      <table className="mt-4 w-full border-collapse text-left text-sm">
        <thead>
          <tr className="text-[11px] uppercase tracking-wider text-slate-400">
            <th className="pb-2 font-semibold">Role</th>
            <th className="pb-2 text-right font-semibold">Users</th>
            <th className="pb-2 text-right font-semibold">Percentage</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {topRoles.map((row) => (
            <tr key={row.role}>
              <td className="py-3 font-medium text-slate-800">{row.role}</td>
              <td className="py-3 text-right font-semibold text-slate-900">
                {row.users.toLocaleString("en-IN")}
              </td>
              <td className="py-3 text-right text-slate-600">
                {row.percentage}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
