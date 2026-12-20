import StatusChip from "@/components/admin/kit/StatusChip";
import type { PaymentRecordStatus } from "@/types/admin";

export default function PaymentStatusBadge({
  status,
}: {
  status: PaymentRecordStatus;
}) {
  return <StatusChip status={status} />;
}
