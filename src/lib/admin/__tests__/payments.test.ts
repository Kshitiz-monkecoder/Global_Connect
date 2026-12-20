import { describe, expect, it } from "vitest";
import { normalizePaymentInstructions } from "@/lib/payments/instructions";
import {
  buildAdminPaymentWhere,
  parseAdminPaymentListParams,
  parseChartCurrency,
  recordPaymentSchema,
  recordRefundSchema,
} from "../payments";

describe("payment list params and where", () => {
  it("parses invalid values safely", () => {
    const params = parseAdminPaymentListParams({
      q: "GC-ABC",
      method: "BITCOIN",
      kind: "BOGUS",
      dateFrom: "not-a-date",
      page: "-2",
    });
    expect(params.q).toBe("GC-ABC");
    expect(params.method).toBe("");
    expect(params.kind).toBe("");
    expect(params.dateFrom).toBe("");
    expect(params.page).toBe(1);
    expect(parseChartCurrency("JPY")).toBe("JPY");
    expect(parseChartCurrency("usd")).toBe("INR");
  });

  it("builds filters for method, kind, date range and search", () => {
    const where = buildAdminPaymentWhere({
      q: "GC-123",
      method: "CASH",
      kind: "REFUND",
      dateFrom: "2030-01-01",
      dateTo: "2030-01-31",
    });
    expect(where.method).toBe("CASH");
    expect(where.kind).toBe("REFUND");
    expect(where.paidAt).toMatchObject({
      gte: new Date("2030-01-01T00:00:00.000Z"),
      lt: new Date("2030-02-01T00:00:00.000Z"),
    });
    expect(where.OR).toHaveLength(2);
  });
});

describe("payment schemas", () => {
  it("validates payment amounts, method and optional fixed currency", () => {
    const base = {
      bookingId: "11111111-1111-4111-8111-111111111111",
      amount: "10000",
      method: "CASH",
      reference: "",
      note: "",
      paidAt: "",
    };
    expect(recordPaymentSchema.parse(base).amount).toBe(10000);
    expect(recordPaymentSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(
      recordPaymentSchema.safeParse({ ...base, currency: "JPY" }).success
    ).toBe(true);
    expect(
      recordPaymentSchema.safeParse({ ...base, method: "CRYPTO" }).success
    ).toBe(false);
  });

  it("requires refund reason and positive amount", () => {
    const base = {
      bookingId: "11111111-1111-4111-8111-111111111111",
      amount: 100,
      reason: "Customer cancellation",
    };
    expect(recordRefundSchema.safeParse(base).success).toBe(true);
    expect(
      recordRefundSchema.safeParse({ ...base, reason: "" }).success
    ).toBe(false);
    expect(recordRefundSchema.safeParse({ ...base, amount: 0 }).success).toBe(
      false
    );
  });

  it("normalises payment instruction settings", () => {
    expect(
      normalizePaymentInstructions({ inr: "UPI: gc@upi", jpy: "Bank transfer" })
    ).toEqual({ INR: "UPI: gc@upi", JPY: "Bank transfer" });
    expect(normalizePaymentInstructions(null)).toEqual({ INR: "", JPY: "" });
    expect(normalizePaymentInstructions("Pay by cash")).toEqual({
      INR: "Pay by cash",
      JPY: "Pay by cash",
    });
  });
});
