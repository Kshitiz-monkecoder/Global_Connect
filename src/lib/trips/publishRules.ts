export interface PublishRuleInput {
  title: string;
  slug: string;
  countryId?: string | null;
  summary: string;
  about: string;
  heroImage: string;
  nights: number;
  itinerary: unknown;
  inclusions: string[];
  prices: Array<{ currency: string; adult: number }>;
  openDepartures?: number;
}

export interface PublishRuleResult {
  key: string;
  label: string;
  passed: boolean;
}

export interface PublishRuleEvaluation {
  blockers: PublishRuleResult[];
  warnings: PublishRuleResult[];
}

function priceAdult(
  prices: Array<{ currency: string; adult: number }>,
  currency: "INR" | "JPY"
): number {
  return prices.find((price) => price.currency === currency)?.adult ?? 0;
}

export function countItineraryDays(itinerary: unknown): number {
  if (!Array.isArray(itinerary)) return 0;
  return itinerary.filter((item) => {
    if (!item || typeof item !== "object") return false;
    const record = item as Record<string, unknown>;
    const title = typeof record.title === "string" ? record.title.trim() : "";
    const description =
      typeof record.description === "string" ? record.description.trim() : "";
    return Boolean(title || description);
  }).length;
}

export function evaluatePublishRules(
  input: PublishRuleInput
): PublishRuleEvaluation {
  const openDepartures = input.openDepartures ?? 0;

  const blockers: PublishRuleResult[] = [
    {
      key: "title",
      label: "Title is set",
      passed: input.title.trim().length > 0,
    },
    {
      key: "slug",
      label: "Slug is set",
      passed: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug),
    },
    {
      key: "country",
      label: "Country is selected",
      passed: Boolean(input.countryId?.trim()),
    },
    {
      key: "summary",
      label: "Summary is set",
      passed: input.summary.trim().length > 0,
    },
    {
      key: "about",
      label: "About section is set",
      passed: input.about.trim().length > 0,
    },
    {
      key: "heroImage",
      label: "Hero image is added",
      passed: input.heroImage.trim().length > 0,
    },
    {
      key: "priceInr",
      label: "INR price is greater than 0",
      passed: priceAdult(input.prices, "INR") > 0,
    },
    {
      key: "priceJpy",
      label: "JPY price is greater than 0",
      passed: priceAdult(input.prices, "JPY") > 0,
    },
    {
      key: "nights",
      label: "At least 1 night",
      passed: input.nights >= 1,
    },
    {
      key: "itinerary",
      label: "At least 1 itinerary day",
      passed: countItineraryDays(input.itinerary) >= 1,
    },
    {
      key: "inclusions",
      label: "At least 1 inclusion",
      passed: input.inclusions.some((item) => item.trim().length > 0),
    },
  ];

  const warnings: PublishRuleResult[] = [
    {
      key: "departures",
      label:
        openDepartures > 0
          ? `${openDepartures} open ${openDepartures === 1 ? "departure" : "departures"}`
          : "No open departures yet (you can still publish)",
      passed: openDepartures > 0,
    },
  ];

  return { blockers, warnings };
}

export function failedBlockerLabels(evaluation: PublishRuleEvaluation): string[] {
  return evaluation.blockers
    .filter((rule) => !rule.passed)
    .map((rule) => rule.label);
}

export type TripStatusValue = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export function canTripTransition(
  from: TripStatusValue,
  to: TripStatusValue
): boolean {
  if (from === to) return true;
  if (from === "DRAFT" && (to === "PUBLISHED" || to === "ARCHIVED")) return true;
  if (from === "PUBLISHED" && (to === "DRAFT" || to === "ARCHIVED")) return true;
  if (from === "ARCHIVED" && to === "DRAFT") return true;
  return false;
}
