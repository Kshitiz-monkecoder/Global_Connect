import "server-only";
import { Prisma } from "@prisma/client";
import { CURRENCIES, type Currency } from "@/config/currency";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import { formatDuration } from "@/lib/format";
import {
  DURATION_BANDS,
  MONTHS,
  TRIP_PAGE_SIZE,
  type TripSortId,
} from "@/lib/trips/filters";
import type { Faq, TourTheme } from "@/types/travel";
import type {
  CountryBase,
  CountryView,
  OfferView,
  TripCardView,
} from "@/types/catalog";
import {
  countryDetailSelect,
  faqSelect,
  offerSelect,
  tripCardSelect,
  tripDetailSelect,
} from "@/server/queries/_select";
import type { TripDetailRow } from "@/server/queries/_select";

type TripCardRow = Prisma.TripGetPayload<{
  select: typeof tripCardSelect;
}>;

export interface GetTripsArgs {
  currency: Currency;
  country?: string;
  q?: string;
  duration?: string;
  budget?: string;
  theme?: string;
  month?: string;
  rating?: number;
  sort?: TripSortId;
  page?: number;
}

export interface TripListResult {
  trips: TripCardView[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasReviews: boolean;
}

interface ThemeCountRow {
  theme: string;
  tripCount: number;
  image: string | null;
}

export function toTripCardView(
  row: TripCardRow,
  currency: Currency
): TripCardView | null {
  const price = row.prices.find((item) => item.currency === currency);
  if (!price) return null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    route: row.route,
    summary: row.summary,
    heroImage: row.heroImage,
    nights: row.nights,
    days: row.days,
    badge: row.badge,
    themes: row.themes,
    bestMonths: row.bestMonths,
    featured: row.featured,
    ratingAvg: row.ratingAvg,
    reviewCount: row.reviewCount,
    country: {
      slug: row.country.slug,
      name: row.country.name,
      code: row.country.code,
      cardImage: row.country.cardImage,
    },
    price: price.adult,
    originalPrice: price.original,
    currency,
  };
}

export async function getActiveCountries(
  currency: Currency
): Promise<CountryView[]> {
  if (!isDatabaseConfigured()) return [];

  const prisma = getPrisma();
  const [countries, tripRows] = await Promise.all([
    prisma.country.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: countryDetailSelect,
    }),
    prisma.trip.findMany({
      where: {
        status: "PUBLISHED",
        country: { isActive: true },
        prices: { some: { currency } },
      },
      select: {
        countryId: true,
        prices: { where: { currency }, select: { adult: true } },
      },
    }),
  ]);

  const stats = new Map<string, { count: number; minPrice: number | null }>();
  for (const row of tripRows) {
    const entry = stats.get(row.countryId) ?? { count: 0, minPrice: null };
    entry.count += 1;
    const adult = row.prices[0]?.adult;
    if (typeof adult === "number" && (entry.minPrice === null || adult < entry.minPrice)) {
      entry.minPrice = adult;
    }
    stats.set(row.countryId, entry);
  }

  return countries.map((country) => {
    const entry = stats.get(country.id);
    return {
      ...country,
      tripCount: entry?.count ?? 0,
      startingPrice: entry?.minPrice ?? null,
      currency,
    };
  });
}

export async function getCountryBySlug(
  slug: string
): Promise<CountryBase | null> {
  if (!isDatabaseConfigured()) return null;

  const country = await getPrisma().country.findFirst({
    where: { slug, isActive: true },
    select: countryDetailSelect,
  });

  return country ?? null;
}

export async function getFeaturedTrips(
  limit: number,
  currency: Currency
): Promise<TripCardView[]> {
  if (!isDatabaseConfigured()) return [];

  const rows = await getPrisma().trip.findMany({
    where: {
      status: "PUBLISHED",
      featured: true,
      country: { isActive: true },
      prices: { some: { currency } },
    },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    take: limit,
    select: tripCardSelect,
  });

  return rows
    .map((row) => toTripCardView(row, currency))
    .filter((trip): trip is TripCardView => trip !== null);
}

export async function getTopTrips(
  limit: number,
  currency: Currency
): Promise<Array<{ slug: string; title: string }>> {
  if (!isDatabaseConfigured()) return [];

  return getPrisma().trip.findMany({
    where: {
      status: "PUBLISHED",
      country: { isActive: true },
      prices: { some: { currency } },
    },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    take: limit,
    select: { slug: true, title: true },
  });
}

export interface TripDetailResult {
  trip: TripDetailRow;
  similarTrips: TripCardView[];
}

export async function getTripBySlug(
  slug: string,
  options: {
    currency?: Currency;
    includeUnpublished?: boolean;
    includeSimilar?: boolean;
  } = {}
): Promise<TripDetailResult | null> {
  if (!isDatabaseConfigured()) return null;

  const prisma = getPrisma();
  const currency = options.currency ?? "INR";

  const trip = await prisma.trip.findUnique({
    where: { slug },
    select: tripDetailSelect,
  });

  if (!trip) return null;
  if (
    !options.includeUnpublished &&
    (trip.status !== "PUBLISHED" || !trip.country.isActive)
  ) {
    return null;
  }

  let similarTrips: TripCardView[] = [];
  if (options.includeSimilar !== false) {
    const rows = await prisma.trip.findMany({
      where: {
        status: "PUBLISHED",
        country: { isActive: true, slug: trip.country.slug },
        prices: { some: { currency } },
        id: { not: trip.id },
      },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { title: "asc" }],
      take: 3,
      select: tripCardSelect,
    });

    similarTrips = rows
      .map((row) => toTripCardView(row, currency))
      .filter((item): item is TripCardView => item !== null);
  }

  return { trip, similarTrips };
}

export async function getTrips(args: GetTripsArgs): Promise<TripListResult> {
  const empty: TripListResult = {
    trips: [],
    total: 0,
    page: 1,
    pageSize: TRIP_PAGE_SIZE,
    totalPages: 1,
    hasReviews: false,
  };

  if (!isDatabaseConfigured()) return empty;

  const prisma = getPrisma();
  const { currency } = args;

  const priceFilter: Prisma.TripPriceWhereInput = { currency };
  const budgetBand = args.budget
    ? CURRENCIES[currency].budgetBands.find((band) => band.id === args.budget)
    : undefined;

  if (budgetBand) {
    const adultFilter: Prisma.IntFilter = {};
    if (budgetBand.min !== null) adultFilter.gte = budgetBand.min;
    if (budgetBand.max !== null) adultFilter.lt = budgetBand.max;
    if (Object.keys(adultFilter).length > 0) {
      priceFilter.adult = adultFilter;
    }
  }

  const where: Prisma.TripWhereInput = {
    status: "PUBLISHED",
    country: {
      isActive: true,
      ...(args.country ? { slug: args.country } : {}),
    },
    prices: { some: priceFilter },
  };

  const search = args.q?.trim();
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { route: { contains: search, mode: "insensitive" } },
      { summary: { contains: search, mode: "insensitive" } },
      { country: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  const durationBand = args.duration
    ? DURATION_BANDS.find((band) => band.id === args.duration)
    : undefined;
  if (durationBand) {
    const nightsFilter: Prisma.IntFilter = {};
    if (durationBand.min !== null) nightsFilter.gte = durationBand.min;
    if (durationBand.max !== null) nightsFilter.lte = durationBand.max;
    where.nights = nightsFilter;
  }

  if (args.month && (MONTHS as readonly string[]).includes(args.month)) {
    where.bestMonths = { has: args.month };
  }

  const theme = args.theme?.trim();
  if (theme) {
    where.themes = { has: theme };
  }

  if (typeof args.rating === "number" && args.rating > 0) {
    where.ratingAvg = { gte: args.rating };
    where.reviewCount = { gt: 0 };
  }

  const [rows, ratedCount] = await Promise.all([
    prisma.trip.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      select: tripCardSelect,
    }),
    prisma.trip.count({
      where: {
        status: "PUBLISHED",
        country: {
          isActive: true,
          ...(args.country ? { slug: args.country } : {}),
        },
        reviewCount: { gt: 0 },
        prices: { some: { currency } },
      },
    }),
  ]);

  const views = rows
    .map((row) => toTripCardView(row, currency))
    .filter((trip): trip is TripCardView => trip !== null);

  const sort = args.sort ?? "recommended";
  if (sort === "price-asc") {
    views.sort(
      (a, b) => a.price - b.price || a.title.localeCompare(b.title)
    );
  } else if (sort === "price-desc") {
    views.sort(
      (a, b) => b.price - a.price || a.title.localeCompare(b.title)
    );
  } else if (sort === "rating") {
    views.sort(
      (a, b) =>
        b.ratingAvg - a.ratingAvg ||
        b.reviewCount - a.reviewCount ||
        a.title.localeCompare(b.title)
    );
  } else if (sort === "shortest") {
    views.sort(
      (a, b) => a.nights - b.nights || a.title.localeCompare(b.title)
    );
  }

  const total = views.length;
  const totalPages = Math.max(1, Math.ceil(total / TRIP_PAGE_SIZE));
  const requestedPage = Math.max(1, args.page ?? 1);
  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * TRIP_PAGE_SIZE;

  return {
    trips: views.slice(start, start + TRIP_PAGE_SIZE),
    total,
    page,
    pageSize: TRIP_PAGE_SIZE,
    totalPages,
    hasReviews: ratedCount > 0,
  };
}

export async function getThemesWithCounts(
  countrySlug?: string
): Promise<TourTheme[]> {
  if (!isDatabaseConfigured()) return [];

  const query = Prisma.sql`
    select
      theme,
      count(*)::int as "tripCount",
      (array_agg(t.hero_image order by t.sort_order asc, t.title asc))[1] as image
    from public.trips t
    cross join lateral unnest(t.themes) as theme
    join public.countries c
      on c.id = t.country_id
      and c.is_active = true
    where t.status = 'PUBLISHED'
      ${countrySlug ? Prisma.sql`and c.slug = ${countrySlug}` : Prisma.empty}
    group by theme
    order by "tripCount" desc, theme asc
  `;

  const rows = await getPrisma().$queryRaw<ThemeCountRow[]>(query);

  return rows.map((row) => ({
    id: row.theme.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label: row.theme,
    tourCount: Number(row.tripCount),
    image: row.image ?? "/tours/mountain-lake.png",
  }));
}

export async function getActiveOffers(
  kind: "OFFER" | "DEAL",
  currency: Currency
): Promise<OfferView[]> {
  if (!isDatabaseConfigured()) return [];

  const rows = await getPrisma().offer.findMany({
    where: {
      isActive: true,
      kind,
      OR: [
        { tripId: null },
        { trip: { status: "PUBLISHED", country: { isActive: true } } },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: offerSelect,
  });

  const views: OfferView[] = [];
  for (const row of rows) {
    const linked = row.trip;
    const linkedPrice = linked
      ? linked.prices.find((price) => price.currency === currency)
      : undefined;
    const price = linked
      ? (linkedPrice?.adult ?? null)
      : currency === "INR"
        ? row.priceInr
        : row.priceJpy;

    if (linked && price === null) continue;

    views.push({
      id: row.id,
      kind: row.kind,
      title: row.title,
      subtitle: row.subtitle,
      image: row.image,
      badge: row.badge,
      href: linked ? `/tours/${linked.slug}` : "/tours",
      price,
      originalPrice: linked ? (linkedPrice?.original ?? null) : null,
      currency,
      route: linked?.route ?? null,
      duration: linked
        ? formatDuration(linked.nights, linked.days)
        : null,
      countryName: linked?.country.name ?? null,
      tripTitle: linked?.title ?? null,
    });
  }

  return views;
}

export async function getFaqs(): Promise<Faq[]> {
  if (!isDatabaseConfigured()) return [];

  const rows = await getPrisma().faq.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: faqSelect,
  });

  return rows.map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
  }));
}

export async function getSiteSetting<T = unknown>(
  key: string
): Promise<T | null> {
  if (!isDatabaseConfigured()) return null;

  const row = await getPrisma().siteSetting.findUnique({
    where: { key },
    select: { value: true },
  });

  return (row?.value ?? null) as T | null;
}
