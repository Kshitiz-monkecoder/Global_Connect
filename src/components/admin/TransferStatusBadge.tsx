import StatusChip from "@/components/admin/kit/StatusChip";
import type { TransferStatus } from "@/types/admin";

export default function TransferStatusBadge({
  status,
}: {
  status: TransferStatus;
}) {
  return <StatusChip status={status} />;
}
