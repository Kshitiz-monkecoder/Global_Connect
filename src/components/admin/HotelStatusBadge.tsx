import StatusChip from "@/components/admin/kit/StatusChip";
import type { HotelStatus } from "@/types/admin";

export default function HotelStatusBadge({ status }: { status: HotelStatus }) {
  return (
    <StatusChip
      status={status}
      tone={status === "Inactive" ? "danger" : undefined}
    />
  );
}
