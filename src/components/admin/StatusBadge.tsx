import StatusChip from "@/components/admin/kit/StatusChip";
import type { BookingStatus } from "@/types/admin";

export default function StatusBadge({ status }: { status: BookingStatus }) {
  return <StatusChip status={status} />;
}
