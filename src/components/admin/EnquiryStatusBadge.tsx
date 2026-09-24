import type { EnquiryStatus } from "@/types/admin";

const styles: Record<EnquiryStatus, string> = {
  New: "bg-blue-50 text-blue-700 ring-blue-200",
  "In Progress": "bg-amber-50 text-amber-700 ring-amber-200",
  Resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Pending: "bg-violet-50 text-violet-700 ring-violet-200",
};

const dots: Record<EnquiryStatus, string> = {
  New: "bg-blue-500",
  "In Progress": "bg-amber-500",
  Resolved: "bg-emerald-500",
  Pending: "bg-violet-500",
};

export default function EnquiryStatusBadge({
  status,
}: {
  status: EnquiryStatus;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {status}
    </span>
  );
}
