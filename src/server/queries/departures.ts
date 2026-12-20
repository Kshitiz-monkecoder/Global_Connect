import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import type {
  AdminDeparturePriceOverrides,
  AdminDepartureRow,
} from "@/types/admin-trips";

function normalizeOverrides(value: unknown): AdminDeparturePriceOverrides | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const overrides: AdminDeparturePriceOverrides = {};
  if (typeof record.INR === "number" && Number.isFinite(record.INR) && record.INR > 0) {
    overrides.INR = record.INR;
  }
  if (typeof record.JPY === "number" && Number.isFinite(record.JPY) && record.JPY > 0) {
    overrides.JPY = record.JPY;
  }
  return Object.keys(overrides).length > 0 ? overrides : null;
}

export async function getAdminDeparturesForTrip(
  tripId: string
): Promise<AdminDepartureRow[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    const rows = await getPrisma().departure.findMany({
      where: { tripId },
      orderBy: { startDate: "asc" },
      select: {
        id: true,
        tripId: true,
        startDate: true,
        seatsTotal: true,
        seatsBooked: true,
        priceOverrides: true,
        status: true,
        _count: { select: { bookings: true } },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      tripId: row.tripId,
      startDate: row.startDate.toISOString().slice(0, 10),
      seatsTotal: row.seatsTotal,
      seatsBooked: row.seatsBooked,
      seatsLeft: Math.max(0, row.seatsTotal - row.seatsBooked),
      priceOverrides: normalizeOverrides(row.priceOverrides),
      status: row.status === "OPEN" ? "OPEN" : "CLOSED",
      bookingsCount: row._count.bookings,
    }));
  } catch {
    return [];
  }
}
