import type { UserAccountStatus } from "@/types/admin";

const styles: Record<UserAccountStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Inactive: "bg-red-50 text-red-700 ring-red-200",
};

const dots: Record<UserAccountStatus, string> = {
  Active: "bg-emerald-500",
  Pending: "bg-amber-500",
  Inactive: "bg-red-500",
};

export default function UserStatusBadge({
  status,
}: {
  status: UserAccountStatus;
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
