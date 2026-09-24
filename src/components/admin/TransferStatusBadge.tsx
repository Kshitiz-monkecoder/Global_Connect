import type { TransferStatus } from "@/types/admin";

const styles: Record<TransferStatus, string> = {
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Cancelled: "bg-red-50 text-red-700 ring-red-200",
};

const dots: Record<TransferStatus, string> = {
  Completed: "bg-emerald-500",
  Pending: "bg-amber-500",
  Cancelled: "bg-red-500",
};

export default function TransferStatusBadge({
  status,
}: {
  status: TransferStatus;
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
