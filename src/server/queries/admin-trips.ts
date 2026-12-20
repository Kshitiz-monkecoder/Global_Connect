import "server-only";
import type { Prisma } from "@prisma/client";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import { TRIP_PAGE_SIZE, type AdminTripListParams } from "@/lib/admin/trips";
import { getSiteSetting } from "@/server/queries/catalog";
import type {
  AdminCountryOption,
  AdminTripEditorData,
  AdminTripFaq,
  AdminTripHighlight,
  AdminTripItineraryDay,
  AdminTripListResult,
  AdminTripPrices,
  AdminTripStats,
  TripStatusValue,
} from "@/types/admin-trips";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function normalizeTripHighlights(
  value: unknown
): AdminTripHighlight[] {
  if (!Array.isArray(value)) return [];
  const highlights: AdminTripHighlight[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const label = asString(item.label).trim();
    if (!label) continue;
    highlights.push({ icon: asString(item.icon).trim() || "Star", label });
  }
  return highlights;
}

export function normalizeTripItinerary(
  value: unknown
): AdminTripItineraryDay[] {
  if (!Array.isArray(value)) return [];
  const days: AdminTripItineraryDay[] = [];
  value.forEach((item, index) => {
    if (!isRecord(item)) return;
    const title = asString(item.title).trim();
    const description = asString(item.description).trim();
    if (!title && !description) return;
    const rawDay = item.day;
    const dayNumber =
      typeof rawDay === "number" && Number.isFinite(rawDay)
        ? Math.round(rawDay)
        : index + 1;
    days.push({
      day: dayNumber,
      title: title || `Day ${dayNumber}`,
      description,
      overnight: asString(item.overnight).trim(),
      image: asString(item.image).trim(),
    });
  });
  return days;
}

export function normalizeTripFaqs(value: unknown): AdminTripFaq[] {
  if (!Array.isArray(value)) return [];
  const faqs: AdminTripFaq[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const question = asString(item.question).trim();
    const answer = asString(item.answer).trim();
    if (!question || !answer) continue;
    faqs.push({ question, answer });
  }
  return faqs;
}

function toPrices(
  prices: Array<{
    currency: string;
    adult: number;
    child: number;
    original: number | null;
  }>
): AdminTripPrices {
  const pick = (currency: "INR" | "JPY") => {
    const match = prices.find((price) => price.currency === currency);
    return {
      adult: match?.adult ?? 0,
      child: match?.child ?? 0,
      original: match?.original ?? null,
    };
  };
  return { INR: pick("INR"), JPY: pick("JPY") };
}

export async function getAdminTripStats(): Promise<AdminTripStats> {
  const empty: AdminTripStats = {
    total: 0,
    published: 0,
    drafts: 0,
    noOpenDepartures: 0,
  };
  if (!isDatabaseConfigured()) return empty;

  try {
    const prisma = getPrisma();
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [total, published, drafts, noOpenDepartures] = await Promise.all([
      prisma.trip.count(),
      prisma.trip.count({ where: { status: "PUBLISHED" } }),
      prisma.trip.count({ where: { status: "DRAFT" } }),
      prisma.trip.count({
        where: {
          status: { in: ["DRAFT", "PUBLISHED"] },
          departures: {
            none: { status: "OPEN", startDate: { gte: today } },
          },
        },
      }),
    ]);

    return { total, published, drafts, noOpenDepartures };
  } catch {
    return empty;
  }
}

export async function getAdminTrips(
  params: AdminTripListParams
): Promise<AdminTripListResult> {
  const empty: AdminTripListResult = {
    rows: [],
    total: 0,
    page: 1,
    pageSize: TRIP_PAGE_SIZE,
    totalPages: 1,
  };
  if (!isDatabaseConfigured()) return empty;

  try {
    const prisma = getPrisma();
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const where: Prisma.TripWhereInput = {};
    if (params.q) {
      where.OR = [
        { title: { contains: params.q, mode: "insensitive" } },
        { route: { contains: params.q, mode: "insensitive" } },
        { slug: { contains: params.q, mode: "insensitive" } },
      ];
    }
    if (params.country) {
      where.country = { slug: params.country };
    }
    if (params.status) {
      where.status = params.status;
    }

    const dir = params.dir === "asc" ? "asc" : "desc";
    let orderBy: Prisma.TripOrderByWithRelationInput[];
    switch (params.sort) {
      case "title":
        orderBy = [{ title: dir }];
        break;
      case "created":
        orderBy = [{ createdAt: dir }];
        break;
      case "status":
        orderBy = [{ status: dir }, { updatedAt: "desc" }];
        break;
      default:
        orderBy = [{ updatedAt: dir }];
    }

    const total = await prisma.trip.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / TRIP_PAGE_SIZE));
    const page = Math.min(Math.max(1, params.page), totalPages);
    const start = (page - 1) * TRIP_PAGE_SIZE;

    const rows = await prisma.trip.findMany({
      where,
      orderBy,
      skip: start,
      take: TRIP_PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        title: true,
        route: true,
        status: true,
        featured: true,
        heroImage: true,
        nights: true,
        days: true,
        updatedAt: true,
        country: { select: { name: true, slug: true } },
        prices: {
          select: { currency: true, adult: true, child: true, original: true },
        },
        _count: { select: { bookings: true } },
        departures: {
          where: { status: "OPEN", startDate: { gte: today } },
          orderBy: { startDate: "asc" },
          select: { startDate: true, seatsTotal: true, seatsBooked: true },
        },
      },
    });

    return {
      rows: rows.map((trip) => {
        const next = trip.departures[0];
        return {
          id: trip.id,
          slug: trip.slug,
          title: trip.title,
          route: trip.route,
          countryName: trip.country.name,
          countrySlug: trip.country.slug,
          status: trip.status as TripStatusValue,
          featured: trip.featured,
          heroImage: trip.heroImage,
          nights: trip.nights,
          days: trip.days,
          prices: toPrices(trip.prices),
          nextDeparture: next
            ? {
                startDate: next.startDate.toISOString(),
                seatsLeft: Math.max(0, next.seatsTotal - next.seatsBooked),
              }
            : null,
          openDepartures: trip.departures.length,
          bookingsCount: trip._count.bookings,
          updatedAt: trip.updatedAt.toISOString(),
        };
      }),
      total,
      page,
      pageSize: TRIP_PAGE_SIZE,
      totalPages,
    };
  } catch {
    return empty;
  }
}

export async function getAdminTripById(
  id: string
): Promise<AdminTripEditorData | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const trip = await getPrisma().trip.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        title: true,
        countryId: true,
        route: true,
        summary: true,
        about: true,
        badge: true,
        featured: true,
        themes: true,
        bestMonths: true,
        nights: true,
        days: true,
        heroImage: true,
        gallery: true,
        brochureUrl: true,
        offerEndsAt: true,
        highlights: true,
        itinerary: true,
        inclusions: true,
        exclusions: true,
        faqs: true,
        status: true,
        updatedAt: true,
        country: { select: { name: true, slug: true } },
        prices: {
          select: { currency: true, adult: true, child: true, original: true },
        },
        _count: { select: { bookings: true } },
        departures: {
          where: { status: "OPEN" },
          select: { id: true },
        },
      },
    });
    if (!trip) return null;

    return {
      id: trip.id,
      slug: trip.slug,
      title: trip.title,
      countryId: trip.countryId,
      countryName: trip.country.name,
      countrySlug: trip.country.slug,
      route: trip.route,
      summary: trip.summary,
      about: trip.about,
      badge: trip.badge ?? "",
      featured: trip.featured,
      themes: trip.themes,
      bestMonths: trip.bestMonths,
      nights: trip.nights,
      days: trip.days,
      prices: toPrices(trip.prices),
      heroImage: trip.heroImage,
      gallery: trip.gallery,
      brochureUrl: trip.brochureUrl,
      offerEndsAt: trip.offerEndsAt ? trip.offerEndsAt.toISOString() : null,
      highlights: normalizeTripHighlights(trip.highlights),
      itinerary: normalizeTripItinerary(trip.itinerary),
      inclusions: trip.inclusions,
      exclusions: trip.exclusions,
      faqs: normalizeTripFaqs(trip.faqs),
      status: trip.status as TripStatusValue,
      updatedAt: trip.updatedAt.toISOString(),
      bookingsCount: trip._count.bookings,
      openDepartures: trip.departures.length,
    };
  } catch {
    return null;
  }
}

export async function getAdminCountryOptions(): Promise<AdminCountryOption[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    return getPrisma().country.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, slug: true, name: true },
    });
  } catch {
    return [];
  }
}

export async function getAdminFxJpyPerInr(): Promise<number | null> {
  try {
    const value = await getSiteSetting<unknown>("fx");
    if (!isRecord(value)) return null;
    const rate = value.jpyPerInr;
    return typeof rate === "number" && Number.isFinite(rate) && rate > 0
      ? rate
      : null;
  } catch {
    return null;
  }
}
