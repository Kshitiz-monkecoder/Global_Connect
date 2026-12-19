import type { Prisma } from "@prisma/client";

export const countryCardSelect = {
  id: true,
  slug: true,
  name: true,
  code: true,
  tagline: true,
  cardImage: true,
  isActive: true,
  sortOrder: true,
} satisfies Prisma.CountrySelect;

export const countryDetailSelect = {
  ...countryCardSelect,
  description: true,
  heroImage: true,
  bestTime: true,
  visaNote: true,
} satisfies Prisma.CountrySelect;

export const tripPriceSelect = {
  currency: true,
  adult: true,
  child: true,
  original: true,
} satisfies Prisma.TripPriceSelect;

export const departureSelect = {
  id: true,
  tripId: true,
  startDate: true,
  seatsTotal: true,
  seatsBooked: true,
  priceOverrides: true,
  status: true,
} satisfies Prisma.DepartureSelect;

export const faqSelect = {
  id: true,
  question: true,
  answer: true,
  sortOrder: true,
  isActive: true,
} satisfies Prisma.FaqSelect;

export const reviewSelect = {
  id: true,
  rating: true,
  title: true,
  body: true,
  createdAt: true,
  user: { select: { fullName: true, avatarUrl: true } },
} satisfies Prisma.ReviewSelect;

export const tripCardSelect = {
  id: true,
  slug: true,
  title: true,
  route: true,
  summary: true,
  heroImage: true,
  nights: true,
  days: true,
  badge: true,
  themes: true,
  bestMonths: true,
  featured: true,
  sortOrder: true,
  ratingAvg: true,
  reviewCount: true,
  country: { select: countryCardSelect },
  prices: { select: tripPriceSelect },
} satisfies Prisma.TripSelect;

export const tripDetailSelect = {
  ...tripCardSelect,
  status: true,
  about: true,
  gallery: true,
  highlights: true,
  inclusions: true,
  exclusions: true,
  itinerary: true,
  faqs: true,
  brochureUrl: true,
  offerEndsAt: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  departures: {
    where: { status: "OPEN" },
    orderBy: { startDate: "asc" },
    select: departureSelect,
  },
  reviews: {
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    select: reviewSelect,
  },
} satisfies Prisma.TripSelect;

export const offerSelect = {
  id: true,
  kind: true,
  title: true,
  subtitle: true,
  image: true,
  priceInr: true,
  priceJpy: true,
  badge: true,
  startsAt: true,
  endsAt: true,
  isActive: true,
  sortOrder: true,
  trip: {
    select: {
      id: true,
      slug: true,
      title: true,
      route: true,
      heroImage: true,
      nights: true,
      days: true,
      country: { select: { slug: true, name: true, code: true } },
      prices: { select: tripPriceSelect },
    },
  },
} satisfies Prisma.OfferSelect;

export type TripCardRow = TripCard;

export type CountryCard = Prisma.CountryGetPayload<{
  select: typeof countryCardSelect;
}>;
export type TripCard = Prisma.TripGetPayload<{
  select: typeof tripCardSelect;
}>;
export type TripDetail = Prisma.TripGetPayload<{
  select: typeof tripDetailSelect;
}>;
export type TripDetailRow = TripDetail;
export type OfferRow = Prisma.OfferGetPayload<{
  select: typeof offerSelect;
}>;
