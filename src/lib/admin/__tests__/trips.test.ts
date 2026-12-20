import { describe, expect, it } from "vitest";
import {
  convertPriceBlock,
  slugify,
  tripEditorSchema,
  tripUpdateSchema,
} from "../trips";

const validTrip = {
  title: "Japan Highlights",
  slug: "japan-highlights",
  countryId: "country-1",
  route: "Tokyo • Kyoto",
  summary: "A week across Japan.",
  about: "A detailed description of the trip.",
  badge: "Popular",
  featured: true,
  themes: ["Culture", "Family"],
  bestMonths: ["Mar", "Apr"],
  nights: 6,
  days: 7,
  prices: {
    INR: { adult: 100000, child: 75000, original: 120000 },
    JPY: { adult: 175000, child: 131000, original: 210000 },
  },
  heroImage: "/tours/mountain-lake.png",
  gallery: ["/tours/mountain-lake.png"],
  brochureUrl: null,
  offerEndsAt: null,
  highlights: [{ icon: "Star", label: "Bullet train ride" }],
  itinerary: [
    {
      day: 1,
      title: "Arrive in Tokyo",
      description: "Transfer to hotel",
      overnight: "Tokyo",
      image: "",
    },
  ],
  inclusions: ["Daily breakfast"],
  exclusions: ["Flights"],
  faqs: [{ question: "Is a visa needed?", answer: "Yes for Indian nationals." }],
};

describe("slugify and convertPriceBlock", () => {
  it("builds URL-safe slugs", () => {
    expect(slugify("Tokyo–Kyoto Classic!")).toBe("tokyo-kyoto-classic");
    expect(slugify("  Hokkaido   Winter  ")).toBe("hokkaido-winter");
  });

  it("rounds converted prices to sensible currency steps", () => {
    const jpy = convertPriceBlock(
      { adult: 24990, child: 18740, original: 29990 },
      "INR",
      "JPY",
      1.75
    );
    expect(jpy.adult).toBe(43700);
    expect(jpy.child).toBe(32800);
    expect(jpy.original).toBe(52500);

    const inr = convertPriceBlock(
      { adult: 43700, child: 32800, original: null },
      "JPY",
      "INR",
      1.75
    );
    expect(inr.adult).toBe(24970);
    expect(inr.original).toBeNull();
  });
});

describe("tripEditorSchema", () => {
  it("accepts a complete trip and coerces string numbers from forms", () => {
    const parsed = tripEditorSchema.parse({
      ...validTrip,
      nights: "6",
      days: "7",
      prices: {
        INR: { adult: "100000", child: "75000", original: "120000" },
        JPY: { adult: "175000", child: "131000", original: "" },
      },
    });
    expect(parsed.nights).toBe(6);
    expect(parsed.prices.INR.adult).toBe(100000);
    expect(parsed.prices.JPY.original).toBeNull();
  });

  it("rejects an original price below the sale price", () => {
    const result = tripEditorSchema.safeParse({
      ...validTrip,
      prices: {
        ...validTrip.prices,
        INR: { adult: 100000, child: 75000, original: 90000 },
      },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual([
        "prices",
        "INR",
        "original",
      ]);
    }
  });

  it("rejects invalid slugs, too many gallery images and bad months", () => {
    expect(tripEditorSchema.safeParse({ ...validTrip, slug: "Bad Slug" }).success).toBe(false);
    expect(
      tripEditorSchema.safeParse({
        ...validTrip,
        gallery: Array.from({ length: 13 }, () => "/tours/mountain-lake.png"),
      }).success
    ).toBe(false);
    expect(
      tripEditorSchema.safeParse({ ...validTrip, bestMonths: ["Smarch"] }).success
    ).toBe(false);
  });

  it("requires updatedAt on updates", () => {
    expect(
      tripUpdateSchema.safeParse({
        ...validTrip,
        id: "11111111-1111-4111-8111-111111111111",
        updatedAt: "2026-01-01T00:00:00.000Z",
      }).success
    ).toBe(true);
    expect(
      tripUpdateSchema.safeParse({
        ...validTrip,
        id: "11111111-1111-4111-8111-111111111111",
      }).success
    ).toBe(false);
  });
});
