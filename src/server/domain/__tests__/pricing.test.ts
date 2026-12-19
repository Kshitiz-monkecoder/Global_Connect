import { describe, expect, it } from "vitest";
import {
  calculateTotal,
  parsePriceOverrides,
  priceFor,
} from "@/server/domain/pricing";

const trip = {
  prices: [
    { currency: "INR" as const, adult: 1000, child: 500 },
    { currency: "JPY" as const, adult: 2000, child: 1000 },
  ],
};

describe("priceFor", () => {
  it("uses the trip price when there is no override", () => {
    expect(priceFor(trip, null, "INR")).toEqual({ adult: 1000, child: 500 });
    expect(priceFor(trip, { priceOverrides: null }, "JPY")).toEqual({
      adult: 2000,
      child: 1000,
    });
  });

  it("replaces the adult price and scales the child price on override", () => {
    expect(
      priceFor(trip, { priceOverrides: { INR: 800 } }, "INR")
    ).toEqual({ adult: 800, child: 400 });
  });

  it("rounds overridden prices to whole units", () => {
    expect(
      priceFor(
        { prices: [{ currency: "JPY", adult: 999, child: 333 }] },
        { priceOverrides: { JPY: 1500 } },
        "JPY"
      )
    ).toEqual({ adult: 1500, child: 500 });
  });

  it("throws when the trip has no price in the requested currency", () => {
    const onlyJpy = {
      prices: [{ currency: "JPY" as const, adult: 2000, child: 1000 }],
    };
    expect(() => priceFor(onlyJpy, null, "INR")).toThrow(/No price/);
  });
});

describe("parsePriceOverrides", () => {
  it("keeps only finite non-negative supported currencies", () => {
    expect(
      parsePriceOverrides({ INR: 1200, JPY: -1, USD: 50, other: "x" })
    ).toEqual({ INR: 1200 });
    expect(parsePriceOverrides(null)).toBeNull();
    expect(parsePriceOverrides([100])).toBeNull();
  });
});

describe("calculateTotal", () => {
  it("handles zero children", () => {
    const total = calculateTotal({
      adults: 2,
      children: 0,
      trip,
      departure: null,
      currency: "INR",
    });
    expect(total.adultPrice).toBe(1000);
    expect(total.childPrice).toBe(500);
    expect(total.adultSubtotal).toBe(2000);
    expect(total.childSubtotal).toBe(0);
    expect(total.total).toBe(2000);
  });

  it("adds adults and children in the chosen currency", () => {
    const total = calculateTotal({
      adults: 2,
      children: 1,
      trip,
      departure: null,
      currency: "JPY",
    });
    expect(total.adultSubtotal).toBe(4000);
    expect(total.childSubtotal).toBe(1000);
    expect(total.total).toBe(5000);
    expect(Number.isInteger(total.total)).toBe(true);
  });

  it("uses an override and scales the child total", () => {
    const total = calculateTotal({
      adults: 2,
      children: 1,
      trip,
      departure: { priceOverrides: { INR: 800 } },
      currency: "INR",
    });
    expect(total.adultPrice).toBe(800);
    expect(total.childPrice).toBe(400);
    expect(total.total).toBe(2000);
  });

  it("allows the maximum of 9 travellers", () => {
    const total = calculateTotal({
      adults: 1,
      children: 8,
      trip,
      departure: null,
      currency: "INR",
    });
    expect(total.total).toBe(1000 + 8 * 500);
  });

  it("rejects more than 9 travellers and out-of-range counts", () => {
    expect(() =>
      calculateTotal({
        adults: 2,
        children: 8,
        trip,
        currency: "INR",
      })
    ).toThrow(/up to 9/);
    expect(() =>
      calculateTotal({
        adults: 10,
        children: 0,
        trip,
        currency: "INR",
      })
    ).toThrow(/Adults/);
    expect(() =>
      calculateTotal({
        adults: 1,
        children: 9,
        trip,
        currency: "INR",
      })
    ).toThrow(/Children/);
    expect(() =>
      calculateTotal({
        adults: 0,
        children: 0,
        trip,
        currency: "INR",
      })
    ).toThrow(/Adults/);
  });
});
