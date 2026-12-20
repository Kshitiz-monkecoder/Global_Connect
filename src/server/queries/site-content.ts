import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import type {
  AdminFaqRow,
  AdminOfferRow,
  AdminTripOption,
} from "@/types/admin-content";

export async function getAdminOffers(): Promise<AdminOfferRow[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const rows = await getPrisma().offer.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        kind: true,
        title: true,
        subtitle: true,
        image: true,
        tripId: true,
        priceInr: true,
        priceJpy: true,
        badge: true,
        startsAt: true,
        endsAt: true,
        isActive: true,
        sortOrder: true,
        trip: { select: { title: true } },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      subtitle: row.subtitle,
      image: row.image,
      tripId: row.tripId,
      tripTitle: row.trip?.title ?? null,
      priceInr: row.priceInr,
      priceJpy: row.priceJpy,
      badge: row.badge,
      startsAt: row.startsAt ? row.startsAt.toISOString() : null,
      endsAt: row.endsAt ? row.endsAt.toISOString() : null,
      isActive: row.isActive,
      sortOrder: row.sortOrder,
    }));
  } catch {
    return [];
  }
}

export async function getAdminFaqs(): Promise<AdminFaqRow[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return getPrisma().faq.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        question: true,
        answer: true,
        sortOrder: true,
        isActive: true,
      },
    });
  } catch {
    return [];
  }
}

export async function getAdminTripOptions(): Promise<AdminTripOption[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const rows = await getPrisma().trip.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true, status: true },
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      status: row.status,
    }));
  } catch {
    return [];
  }
}
