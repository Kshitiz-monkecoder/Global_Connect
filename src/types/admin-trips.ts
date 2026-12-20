import type { Currency } from "@/config/currency";

export type TripStatusValue = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface AdminTripPrice {
  adult: number;
  child: number;
  original: number | null;
}

export type AdminTripPrices = Record<Currency, AdminTripPrice>;

export interface AdminTripHighlight {
  icon: string;
  label: string;
}

export interface AdminTripItineraryDay {
  day: number;
  title: string;
  description: string;
  overnight: string;
  image: string;
}

export interface AdminTripFaq {
  question: string;
  answer: string;
}

export interface AdminTripEditorData {
  id: string;
  slug: string;
  title: string;
  countryId: string;
  countryName: string;
  countrySlug: string;
  route: string;
  summary: string;
  about: string;
  badge: string;
  featured: boolean;
  themes: string[];
  bestMonths: string[];
  nights: number;
  days: number;
  prices: AdminTripPrices;
  heroImage: string;
  gallery: string[];
  brochureUrl: string | null;
  offerEndsAt: string | null;
  highlights: AdminTripHighlight[];
  itinerary: AdminTripItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  faqs: AdminTripFaq[];
  status: TripStatusValue;
  updatedAt: string;
  bookingsCount: number;
  openDepartures: number;
}

export interface AdminTripNextDeparture {
  startDate: string;
  seatsLeft: number;
}

export interface AdminTripListRow {
  id: string;
  slug: string;
  title: string;
  route: string;
  countryName: string;
  countrySlug: string;
  status: TripStatusValue;
  featured: boolean;
  heroImage: string;
  nights: number;
  days: number;
  prices: AdminTripPrices;
  nextDeparture: AdminTripNextDeparture | null;
  openDepartures: number;
  bookingsCount: number;
  updatedAt: string;
}

export interface AdminTripStats {
  total: number;
  published: number;
  drafts: number;
  noOpenDepartures: number;
}

export interface AdminTripListResult {
  rows: AdminTripListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminCountryOption {
  id: string;
  slug: string;
  name: string;
}

export interface AdminDeparturePriceOverrides {
  INR?: number;
  JPY?: number;
}

export interface AdminDepartureRow {
  id: string;
  tripId: string;
  startDate: string;
  seatsTotal: number;
  seatsBooked: number;
  seatsLeft: number;
  priceOverrides: AdminDeparturePriceOverrides | null;
  status: "OPEN" | "CLOSED";
  bookingsCount: number;
}
