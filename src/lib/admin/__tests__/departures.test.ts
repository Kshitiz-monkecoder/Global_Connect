import { describe, expect, it } from "vitest";
import {
  departureBulkCreateSchema,
  departureCreateSchema,
  formatDateOnly,
  generateDepartureDates,
  maxBulkUntilDate,
  parseDateOnly,
  priceOverridesSchema,
} from "../departures";

describe("date helpers", () => {
  it("parses valid date-only strings and rejects impossible dates", () => {
    const date = parseDateOnly("2030-01-31");
    expect(date).not.toBeNull();
    expect(date ? formatDateOnly(date) : null).toBe("2030-01-31");
    expect(parseDateOnly("2030-02-31")).toBeNull();
    expect(parseDateOnly("2030-1-5")).toBeNull();
  });

  it("computes the 12-month bulk limit", () => {
    expect(maxBulkUntilDate("2030-01-31")).toBe("2031-01-31");
    expect(maxBulkUntilDate("bad")).toBeNull();
  });
});

describe("generateDepartureDates", () => {
  it("generates every N days", () => {
    const dates = generateDepartureDates(
      {
        startDate: "2030-01-01",
        untilDate: "2030-01-16",
        repeat: "everyN",
        intervalDays: 5,
      },
      "2030-01-01"
    );
    expect(dates).toEqual(["2030-01-01", "2030-01-06", "2030-01-11", "2030-01-16"]);
  });

  it("generates weekly departures on selected weekdays only", () => {
    const dates = generateDepartureDates(
      {
        startDate: "2030-01-01",
        untilDate: "2030-01-31",
        repeat: "weekly",
        weekdays: [1, 3],
      },
      "2030-01-01"
    );
    expect(dates.length).toBeGreaterThan(0);
    for (const date of dates) {
      const parsed = parseDateOnly(date);
      expect(parsed).not.toBeNull();
      expect([1, 3]).toContain(parsed?.getUTCDay());
      expect(date >= "2030-01-01" && date <= "2030-01-31").toBe(true);
    }
  });

  it("skips months without the same day-of-month for monthly repeats", () => {
    const dates = generateDepartureDates(
      {
        startDate: "2030-01-31",
        untilDate: "2030-04-30",
        repeat: "monthly",
      },
      "2030-01-01"
    );
    expect(dates).toEqual(["2030-01-31", "2030-03-31"]);
  });

  it("never includes past dates", () => {
    const dates = generateDepartureDates(
      {
        startDate: "2030-01-01",
        untilDate: "2030-01-16",
        repeat: "everyN",
        intervalDays: 5,
      },
      "2030-01-10"
    );
    expect(dates).toEqual(["2030-01-11", "2030-01-16"]);
  });

  it("returns nothing for invalid or over-12-month ranges", () => {
    expect(
      generateDepartureDates(
        {
          startDate: "2030-02-01",
          untilDate: "2030-01-01",
          repeat: "monthly",
        },
        "2030-01-01"
      )
    ).toEqual([]);
    expect(
      generateDepartureDates(
        {
          startDate: "2030-01-01",
          untilDate: "2031-02-01",
          repeat: "monthly",
        },
        "2030-01-01"
      )
    ).toEqual([]);
    expect(
      generateDepartureDates(
        {
          startDate: "2030-01-01",
          untilDate: "2030-01-31",
          repeat: "weekly",
          weekdays: [],
        },
        "2030-01-01"
      )
    ).toEqual([]);
  });
});

describe("departure schemas", () => {
  it("normalises optional price overrides", () => {
    expect(priceOverridesSchema.parse({ INR: 15000, JPY: "" })).toEqual({
      INR: 15000,
    });
    expect(priceOverridesSchema.parse({ INR: "", JPY: "" })).toBeNull();
    expect(priceOverridesSchema.safeParse({ INR: 0 }).success).toBe(false);
    expect(priceOverridesSchema.safeParse({ JPY: "abc" }).success).toBe(false);
  });

  it("validates single departure input", () => {
    expect(
      departureCreateSchema.safeParse({
        tripId: "11111111-1111-4111-8111-111111111111",
        startDate: "2030-01-01",
        seatsTotal: "12",
        priceOverrides: { INR: "", JPY: "" },
      }).success
    ).toBe(true);
    expect(
      departureCreateSchema.safeParse({
        tripId: "11111111-1111-4111-8111-111111111111",
        startDate: "2030-02-30",
        seatsTotal: 0,
      }).success
    ).toBe(false);
  });

  it("validates bulk schedule rules", () => {
    const base = {
      tripId: "11111111-1111-4111-8111-111111111111",
      startDate: "2030-01-01",
      untilDate: "2030-03-01",
      seatsTotal: 12,
      priceOverrides: { INR: "", JPY: "" },
    };
    expect(
      departureBulkCreateSchema.safeParse({
        ...base,
        repeat: "weekly",
        weekdays: [1, 3],
      }).success
    ).toBe(true);
    expect(
      departureBulkCreateSchema.safeParse({
        ...base,
        repeat: "weekly",
        weekdays: [],
      }).success
    ).toBe(false);
    expect(
      departureBulkCreateSchema.safeParse({
        ...base,
        repeat: "everyN",
        intervalDays: "",
      }).success
    ).toBe(false);
    expect(
      departureBulkCreateSchema.safeParse({
        ...base,
        repeat: "everyN",
        intervalDays: 7,
      }).success
    ).toBe(true);
    expect(
      departureBulkCreateSchema.safeParse({
        ...base,
        untilDate: "2031-06-01",
        repeat: "monthly",
      }).success
    ).toBe(false);
    expect(
      departureBulkCreateSchema.safeParse({
        ...base,
        untilDate: "2029-12-01",
        repeat: "monthly",
      }).success
    ).toBe(false);
  });
});
