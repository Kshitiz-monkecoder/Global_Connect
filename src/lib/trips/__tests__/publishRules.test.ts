import { describe, expect, it } from "vitest";
import {
  canTripTransition,
  evaluatePublishRules,
  failedBlockerLabels,
  type PublishRuleInput,
} from "../publishRules";

const complete: PublishRuleInput = {
  title: "Japan Highlights",
  slug: "japan-highlights",
  countryId: "country-1",
  summary: "A week across Japan.",
  about: "A detailed description of the trip.",
  heroImage: "/tours/mountain-lake.png",
  nights: 6,
  itinerary: [{ day: 1, title: "Arrive in Tokyo", description: "Transfer" }],
  inclusions: ["Daily breakfast"],
  prices: [
    { currency: "INR", adult: 100000 },
    { currency: "JPY", adult: 175000 },
  ],
  openDepartures: 3,
};

describe("evaluatePublishRules", () => {
  it("passes all blockers for a complete trip", () => {
    const evaluation = evaluatePublishRules(complete);
    expect(failedBlockerLabels(evaluation)).toEqual([]);
    expect(evaluation.warnings[0].passed).toBe(true);
  });

  it("lists every missing requirement", () => {
    const evaluation = evaluatePublishRules({
      ...complete,
      title: "",
      slug: "Bad Slug!",
      countryId: "",
      summary: "",
      about: "",
      heroImage: "",
      nights: 0,
      itinerary: [],
      inclusions: [],
      prices: [
        { currency: "INR", adult: 0 },
        { currency: "JPY", adult: 0 },
      ],
    });
    const failed = failedBlockerLabels(evaluation);
    expect(failed).toContain("Title is set");
    expect(failed).toContain("Slug is set");
    expect(failed).toContain("Country is selected");
    expect(failed).toContain("Summary is set");
    expect(failed).toContain("About section is set");
    expect(failed).toContain("Hero image is added");
    expect(failed).toContain("INR price is greater than 0");
    expect(failed).toContain("JPY price is greater than 0");
    expect(failed).toContain("At least 1 night");
    expect(failed).toContain("At least 1 itinerary day");
    expect(failed).toContain("At least 1 inclusion");
  });

  it("treats missing departments as a warning, not a blocker", () => {
    const evaluation = evaluatePublishRules({
      ...complete,
      openDepartures: 0,
    });
    expect(failedBlockerLabels(evaluation)).toEqual([]);
    expect(evaluation.warnings[0].passed).toBe(false);
  });
});

describe("canTripTransition", () => {
  it("allows the trip lifecycle transitions", () => {
    expect(canTripTransition("DRAFT", "PUBLISHED")).toBe(true);
    expect(canTripTransition("PUBLISHED", "ARCHIVED")).toBe(true);
    expect(canTripTransition("ARCHIVED", "DRAFT")).toBe(true);
    expect(canTripTransition("PUBLISHED", "DRAFT")).toBe(true);
  });

  it("rejects publishing directly from archive", () => {
    expect(canTripTransition("ARCHIVED", "PUBLISHED")).toBe(false);
  });
});
