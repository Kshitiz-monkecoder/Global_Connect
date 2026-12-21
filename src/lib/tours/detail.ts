import type { Currency } from "@/config/currency";
import { formatDate, formatDuration } from "@/lib/format";
import type { TripDetailRow } from "@/server/queries/_select";
import type { TripTranslationPayload } from "@/server/queries/trip-translations";
import type {
  Faq,
  TourDay,
  TourDetail,
  TourHighlight,
} from "@/types/travel";

export interface NeedHelpSettings {
  title?: string;
  subtitle?: string;
  phone?: string;
  hours?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseHighlights(value: unknown): TourHighlight[] {
  if (!Array.isArray(value)) return [];
  const highlights: TourHighlight[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const label = asString(item.label);
    if (!label) continue;
    highlights.push({
      icon: asString(item.icon) || "Star",
      label,
    });
  }
  return highlights;
}

function parseItinerary(value: unknown): TourDay[] {
  if (!Array.isArray(value)) return [];
  const days: TourDay[] = [];
  value.forEach((item, index) => {
    if (!isRecord(item)) return;
    const title = asString(item.title);
    const description = asString(item.description);
    if (!title && !description) return;
    const rawDay = item.day;
    const dayLabel =
      typeof rawDay === "number"
        ? `Day ${rawDay}`
        : asString(rawDay) || `Day ${index + 1}`;
    const image = asString(item.image);
    const overnight = asString(item.overnight);
    days.push({
      id: `day-${index + 1}`,
      day: dayLabel,
      title: title || dayLabel,
      description,
      overnight: overnight || undefined,
      image: image || undefined,
    });
  });
  return days;
}

function parseFaqs(value: unknown): Faq[] {
  if (!Array.isArray(value)) return [];
  const faqs: Faq[] = [];
  value.forEach((item, index) => {
    if (!isRecord(item)) return;
    const question = asString(item.question);
    const answer = asString(item.answer);
    if (!question || !answer) return;
    faqs.push({ id: `faq-${index + 1}`, question, answer });
  });
  return faqs;
}

function parsePriceOverride(
  value: unknown,
  currency: Currency
): number | null {
  if (!isRecord(value)) return null;
  const amount = value[currency];
  return typeof amount === "number" && Number.isFinite(amount) ? amount : null;
}

export function toTourDetail(
  trip: TripDetailRow,
  extras: {
    currency: Currency;
    needHelp?: NeedHelpSettings;
    translation?: TripTranslationPayload | null;
    locale?: "en" | "ja";
  }
): TourDetail {
  const currency = extras.currency;
  const isJa = extras.locale === "ja";
  const tr = isJa ? extras.translation ?? null : null;
  const textOr = (translated: unknown, fallback: string) =>
    typeof translated === "string" && translated.trim()
      ? translated.trim()
      : fallback;
  const title = textOr(tr?.title, trip.title);
  const route = textOr(tr?.route, trip.route);
  const summary = textOr(tr?.summary, trip.summary);
  const about = textOr(tr?.about, trip.about);
  const rawHighlights = Array.isArray(tr?.highlights) && tr.highlights.length > 0 ? tr.highlights : trip.highlights;
  const rawItinerary = Array.isArray(tr?.itinerary) && tr.itinerary.length > 0 ? tr.itinerary : trip.itinerary;
  const rawFaqs = Array.isArray(tr?.faqs) && tr.faqs.length > 0 ? tr.faqs : trip.faqs;
  const inclusions = Array.isArray(tr?.inclusions) && tr.inclusions.length > 0 ? tr.inclusions : trip.inclusions;
  const exclusions = Array.isArray(tr?.exclusions) && tr.exclusions.length > 0 ? tr.exclusions : trip.exclusions;
  const selectedPrice = trip.prices.find((price) => price.currency === currency);

  const today = new Date();
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  const departures = trip.departures
    .filter((departure) => new Date(departure.startDate).getTime() >= todayUtc)
    .map((departure) => {
      const seatsLeft = Math.max(0, departure.seatsTotal - departure.seatsBooked);
      return {
        id: departure.id,
        startDate: new Date(departure.startDate).toISOString().slice(0, 10),
        seatsTotal: departure.seatsTotal,
        seatsBooked: departure.seatsBooked,
        seatsLeft,
        priceOverride: parsePriceOverride(departure.priceOverrides, currency),
      };
    });

  const facts: TourDetail["facts"] = [
    {
      icon: "Calendar",
      label: formatDuration(trip.nights, trip.days),
    },
    {
      icon: "MapPin",
      label: trip.country.name,
    },
  ];

  if (trip.bestMonths.length > 0) {
    facts.push({
      icon: "Clock",
      label: isJa
        ? `ベストシーズン：${trip.bestMonths.join("、")}`
        : `Best: ${trip.bestMonths.join(", ")}`,
    });
  }

  facts.push({
    icon: "Users",
    label: isJa
      ? `${departures.length}件の出発日`
      : `${departures.length} group ${
          departures.length === 1 ? "departure" : "departures"
        }`,
  });

  const gallery = trip.gallery.filter((image) => image.trim().length > 0);
  const heroMedia = gallery.slice(0, 4).map((image, index) => ({
    id: `hero-${index + 1}`,
    image,
  }));

  const reviews = trip.reviews.map((review) => ({
    id: review.id,
    name: review.user.fullName?.trim() || "Traveller",
    avatar: review.user.avatarUrl,
    rating: review.rating,
    date: formatDate(review.createdAt),
    title: review.title,
    text: review.body,
  }));

  const needHelp = extras.needHelp;

  return {
    id: trip.id,
    slug: trip.slug,
    title,
    route,
    summary,
    nights: trip.nights,
    days: trip.days,
    heroImage: trip.heroImage,
    heroBadge: trip.badge,
    heroTitle: title,
    flag: trip.country.code,
    breadcrumb: [
      { label: isJa ? "ホーム" : "Home", href: "/" },
      { label: isJa ? "目的地" : "Destinations", href: "/destinations" },
      {
        label: trip.country.name,
        href: `/destinations/${trip.country.slug}`,
      },
      { label: title },
    ],
    facts,
    heroMedia,
    aboutHeading: isJa ? `${title}について` : `About ${title}`,
    about,
    highlights: parseHighlights(rawHighlights),
    itinerary: parseItinerary(rawItinerary),
    offerEndsAt: trip.offerEndsAt ? new Date(trip.offerEndsAt).toISOString() : null,
    brochureUrl: trip.brochureUrl,
    inclusions,
    exclusions,
    gallery,
    reviewSummary: {
      rating: trip.ratingAvg,
      reviewCount: trip.reviewCount,
    },
    reviews,
    faqs: parseFaqs(rawFaqs),
    needHelp: {
      title:
        asString(needHelp?.title) ||
        (isJa ? "このツアーについて質問がありますか？" : "Need help with this trip?"),
      subtitle:
        asString(needHelp?.subtitle) ||
        (isJa ? "旅行の専門家にご相談ください" : "Talk to our travel expert"),
      phone: asString(needHelp?.phone),
      hours: asString(needHelp?.hours),
    },
    contentLocale: isJa ? "ja" : "en",
    translationMissing: isJa && !tr,
    price: selectedPrice
      ? {
          currency,
          adult: selectedPrice.adult,
          child: selectedPrice.child,
          original: selectedPrice.original,
        }
      : null,
    departures,
  };
}
