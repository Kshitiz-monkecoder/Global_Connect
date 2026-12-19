import type { Currency } from "@/config/currency";

export interface TripCardView {
  id: string;
  slug: string;
  title: string;
  route: string;
  summary: string;
  heroImage: string;
  nights: number;
  days: number;
  badge: string | null;
  themes: string[];
  bestMonths: string[];
  featured: boolean;
  ratingAvg: number;
  reviewCount: number;
  country: {
    slug: string;
    name: string;
    code: string;
    cardImage: string;
  };
  price: number;
  originalPrice: number | null;
  currency: Currency;
}

export interface CountryBase {
  id: string;
  slug: string;
  name: string;
  code: string;
  tagline: string;
  description: string;
  heroImage: string;
  cardImage: string;
  bestTime: string;
  visaNote: string;
  isActive: boolean;
  sortOrder: number;
}

export interface CountryView extends CountryBase {
  tripCount: number;
  startingPrice: number | null;
  currency: Currency;
}

export interface OfferView {
  id: string;
  kind: "OFFER" | "DEAL";
  title: string;
  subtitle: string | null;
  image: string;
  badge: string | null;
  href: string;
  price: number | null;
  originalPrice: number | null;
  currency: Currency;
  route: string | null;
  duration: string | null;
  countryName: string | null;
  tripTitle: string | null;
}

export interface HeroSettings {
  eyebrow: string;
  headlineLines: string[];
  scriptWord: string;
  subtitle: string;
  image: string;
}

export interface SiteStats {
  travelers?: string;
  topRated?: string;
}
