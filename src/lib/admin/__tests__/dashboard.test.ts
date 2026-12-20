import { describe, expect, it } from "vitest";
import {
  kolkataDateToUtc,
  kolkataToday,
  parseDashboardParams,
  resolveDashboardRange,
} from "../dashboard";

const now = new Date("2026-12-20T18:30:00.000Z"); // 21 Dec 00:00 in Kolkata

describe("dashboard params", () => {
  it("parses defaults and invalid values safely", () => {
    expect(parseDashboardParams({})).toEqual({
      range: "30d",
      from: "",
      to: "",
      currency: "INR",
    });
    expect(
      parseDashboardParams({
        range: "custom",
        from: "2026-12-01",
        to: "2026-12-15",
        currency: "JPY",
      })
    ).toEqual({
      range: "custom",
      from: "2026-12-01",
      to: "2026-12-15",
      currency: "JPY",
    });
    expect(
      parseDashboardParams({
        range: "weird",
        from: "not-a-date",
        currency: "USD",
      })
    ).toEqual({ range: "30d", from: "", to: "", currency: "INR" });
  });
});

describe("dashboard range resolution in Asia/Kolkata", () => {
  it("computes Kolkata today across the UTC date boundary", () => {
    expect(kolkataToday(now)).toBe("2026-12-21");
    expect(kolkataDateToUtc("2026-12-21").toISOString()).toBe(
      "2026-12-20T18:30:00.000Z"
    );
  });

  it("resolves last 7 days inclusively with an equal previous period", () => {
    const range = resolveDashboardRange(
      { range: "7d", from: "", to: "", currency: "INR" },
      now
    );
    expect(range.from).toBe("2026-12-15");
    expect(range.to).toBe("2026-12-21");
    expect(range.days).toBe(7);
    expect(range.granularity).toBe("day");
    expect(range.buckets).toHaveLength(7);
    expect(range.prevFrom).toBe("2026-12-08");
    expect(range.prevTo).toBe("2026-12-14");
    expect(range.startUtc.toISOString()).toBe("2026-12-14T18:30:00.000Z");
  });

  it("uses weekly buckets for 90 days and this-year ranges", () => {
    const ninety = resolveDashboardRange(
      { range: "90d", from: "", to: "", currency: "INR" },
      now
    );
    expect(ninety.days).toBe(90);
    expect(ninety.granularity).toBe("week");
    expect(ninety.buckets.length).toBeGreaterThan(10);
    expect(ninety.buckets[0].key <= ninety.from).toBe(true);

    const year = resolveDashboardRange(
      { range: "year", from: "", to: "", currency: "INR" },
      now
    );
    expect(year.from).toBe("2026-01-01");
    expect(year.to).toBe("2026-12-21");
    expect(year.granularity).toBe("week");
  });

  it("handles custom ranges and falls back when invalid", () => {
    const custom = resolveDashboardRange(
      {
        range: "custom",
        from: "2026-11-01",
        to: "2026-11-10",
        currency: "INR",
      },
      now
    );
    expect(custom.from).toBe("2026-11-01");
    expect(custom.to).toBe("2026-11-10");
    expect(custom.days).toBe(10);

    const invalid = resolveDashboardRange(
      { range: "custom", from: "2026-11-20", to: "2026-11-01", currency: "INR" },
      now
    );
    expect(invalid.range).toBe("30d");
    expect(invalid.days).toBe(30);
  });
});
