import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import type { AdminDestination } from "@/types/admin";

const countryAdminSelect = {
  id: true,
  slug: true,
  name: true,
  code: true,
  tagline: true,
  description: true,
  heroImage: true,
  cardImage: true,
  bestTime: true,
  visaNote: true,
  isActive: true,
  sortOrder: true,
} as const;

export async function getAdminDestinations(): Promise<AdminDestination[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    const prisma = getPrisma();
    const [countries, counts] = await Promise.all([
      prisma.country.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: countryAdminSelect,
      }),
      prisma.trip.groupBy({
        by: ["countryId", "status"],
        _count: { _all: true },
      }),
    ]);

    const countMap = new Map<string, { published: number; draft: number }>();
    for (const row of counts) {
      const entry = countMap.get(row.countryId) ?? { published: 0, draft: 0 };
      if (row.status === "PUBLISHED") entry.published += row._count._all;
      if (row.status === "DRAFT") entry.draft += row._count._all;
      countMap.set(row.countryId, entry);
    }

    return countries.map((country) => ({
      ...country,
      publishedTrips: countMap.get(country.id)?.published ?? 0,
      draftTrips: countMap.get(country.id)?.draft ?? 0,
    }));
  } catch {
    return [];
  }
}

export async function getAdminDestinationBySlug(
  slug: string
): Promise<AdminDestination | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const prisma = getPrisma();
    const country = await prisma.country.findUnique({
      where: { slug },
      select: countryAdminSelect,
    });
    if (!country) return null;

    const [publishedTrips, draftTrips] = await Promise.all([
      prisma.trip.count({
        where: { countryId: country.id, status: "PUBLISHED" },
      }),
      prisma.trip.count({
        where: { countryId: country.id, status: "DRAFT" },
      }),
    ]);

    return { ...country, publishedTrips, draftTrips };
  } catch {
    return null;
  }
}
