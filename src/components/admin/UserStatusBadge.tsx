import StatusChip from "@/components/admin/kit/StatusChip";
import type { UserAccountStatus } from "@/types/admin";

export default function UserStatusBadge({
  status,
}: {
  status: UserAccountStatus;
}) {
  return (
    <StatusChip
      status={status}
      tone={status === "Inactive" ? "danger" : undefined}
    />
  );
}
