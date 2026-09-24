import EnquiryStatusBadge from "@/components/admin/EnquiryStatusBadge";
import UserAvatar from "@/components/auth/UserAvatar";
import { recentEnquiries } from "@/data/admin";

export default function RecentEnquiriesTable() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Recent Enquiries
        </h2>
        <span
          title="Coming soon"
          className="cursor-not-allowed text-sm font-semibold text-slate-300"
        >
          View All
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Interested In</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {recentEnquiries.map((enquiry) => (
              <tr
                key={`${enquiry.customer}-${enquiry.date}`}
                className="transition-colors hover:bg-slate-50/70"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={enquiry.customer} size={34} />
                    <span className="font-medium text-slate-900">
                      {enquiry.customer}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-4 text-slate-600">
                  {enquiry.interestedIn}
                </td>
                <td className="px-4 py-4">
                  <EnquiryStatusBadge status={enquiry.status} />
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                  {enquiry.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
