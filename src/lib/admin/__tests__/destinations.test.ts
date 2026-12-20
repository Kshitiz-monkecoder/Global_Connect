import { describe, expect, it } from "vitest";
import { countryActiveSchema, countryUpdateSchema } from "../destinations";

const validUpdate = {
  slug: "japan",
  tagline: "Temples, neon skylines and cherry blossoms",
  description: "Explore Tokyo, Kyoto and beyond with handpicked journeys.",
  bestTime: "Mar – May and Oct – Nov",
  visaNote: "Apply for an e-visa before travel.",
  heroImage: "/tours/mountain-lake.png",
  cardImage: "https://demo.supabase.co/storage/v1/object/public/site-media/destinations/japan.jpg",
  sortOrder: "2",
  isActive: true,
};

describe("countryUpdateSchema", () => {
  it("accepts valid destination values and coerces sort order", () => {
    const parsed = countryUpdateSchema.parse(validUpdate);
    expect(parsed.sortOrder).toBe(2);
    expect(parsed.heroImage).toBe("/tours/mountain-lake.png");
  });

  it("strips locked fields such as name and slug changes from the payload", () => {
    const parsed = countryUpdateSchema.parse({
      ...validUpdate,
      name: "Hacked name",
      code: "XX",
    }) as Record<string, unknown>;
    expect(parsed.name).toBeUndefined();
    expect(parsed.code).toBeUndefined();
    expect(parsed.slug).toBe("japan");
  });

  it("rejects an empty sort order or negative number", () => {
    expect(countryUpdateSchema.safeParse({ ...validUpdate, sortOrder: "" }).success).toBe(false);
    expect(countryUpdateSchema.safeParse({ ...validUpdate, sortOrder: "-1" }).success).toBe(false);
    expect(countryUpdateSchema.safeParse({ ...validUpdate, sortOrder: "1.5" }).success).toBe(false);
  });

  it("rejects invalid image paths", () => {
    expect(countryUpdateSchema.safeParse({ ...validUpdate, heroImage: "javascript:alert(1)" }).success).toBe(false);
    expect(countryUpdateSchema.safeParse({ ...validUpdate, cardImage: "" }).success).toBe(false);
  });

  it("requires non-empty copy fields", () => {
    expect(countryUpdateSchema.safeParse({ ...validUpdate, tagline: "" }).success).toBe(false);
    expect(countryUpdateSchema.safeParse({ ...validUpdate, description: "short" }).success).toBe(false);
    expect(countryUpdateSchema.safeParse({ ...validUpdate, bestTime: "" }).success).toBe(false);
    expect(countryUpdateSchema.safeParse({ ...validUpdate, visaNote: "" }).success).toBe(false);
  });
});

describe("countryActiveSchema", () => {
  it("accepts a slug and boolean state", () => {
    expect(countryActiveSchema.parse({ slug: "india", isActive: false })).toEqual({
      slug: "india",
      isActive: false,
    });
  });

  it("rejects missing or non-boolean state", () => {
    expect(countryActiveSchema.safeParse({ slug: "india" }).success).toBe(false);
    expect(countryActiveSchema.safeParse({ slug: "", isActive: true }).success).toBe(false);
  });
});
