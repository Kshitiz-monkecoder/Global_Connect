import StatusChip from "@/components/admin/kit/StatusChip";
import type { EnquiryStatus } from "@/types/admin";

export default function EnquiryStatusBadge({
  status,
}: {
  status: EnquiryStatus;
}) {
  return (
    <StatusChip
      status={status}
      tone={status === "Pending" ? "warning" : undefined}
    />
  );
}
