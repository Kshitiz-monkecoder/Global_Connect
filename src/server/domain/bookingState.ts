import type { BookingStatus } from "@prisma/client";

const NEXT_STATES: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function allowedNext(status: BookingStatus): BookingStatus[] {
  return [...(NEXT_STATES[status] ?? [])];
}

export function canTransition(
  from: BookingStatus,
  to: BookingStatus,
  options?: { departureDate?: Date | string | null; now?: Date }
): boolean {
  if (from === to) return false;
  if (!NEXT_STATES[from]?.includes(to)) return false;

  if (to === "COMPLETED" && options && "departureDate" in options) {
    if (!options.departureDate) return false;
    const departure = new Date(options.departureDate);
    if (Number.isNaN(departure.getTime())) return false;
    const now = options.now ?? new Date();
    if (now.getTime() < departure.getTime()) return false;
  }

  return true;
}
