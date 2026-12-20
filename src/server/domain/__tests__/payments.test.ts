import { describe, expect, it } from "vitest";
import {
  balanceDue,
  computeNetPaid,
  derivePaymentStatus,
  excessOverBalance,
} from "../payments";

describe("payment ledger rules", () => {
  it("derives UNPAID when there are no payments", () => {
    expect(derivePaymentStatus(30000, [])).toBe("UNPAID");
    expect(computeNetPaid([])).toBe(0);
    expect(balanceDue(30000, [])).toBe(30000);
  });

  it("derives PARTIAL then PAID as payments are recorded", () => {
    const partial = [{ kind: "PAYMENT" as const, amount: 10000 }];
    expect(derivePaymentStatus(30000, partial)).toBe("PARTIAL");
    expect(computeNetPaid(partial)).toBe(10000);
    expect(balanceDue(30000, partial)).toBe(20000);

    const paid = [...partial, { kind: "PAYMENT" as const, amount: 20000 }];
    expect(derivePaymentStatus(30000, paid)).toBe("PAID");
    expect(balanceDue(30000, paid)).toBe(0);
  });

  it("derives REFUNDED when net is zero and a refund exists", () => {
    const entries = [
      { kind: "PAYMENT" as const, amount: 30000 },
      { kind: "REFUND" as const, amount: 30000 },
    ];
    expect(computeNetPaid(entries)).toBe(0);
    expect(derivePaymentStatus(30000, entries)).toBe("REFUNDED");
  });

  it("derives PARTIAL after a partial refund and PAID on overpayment", () => {
    const entries = [
      { kind: "PAYMENT" as const, amount: 30000 },
      { kind: "REFUND" as const, amount: 5000 },
    ];
    expect(derivePaymentStatus(30000, entries)).toBe("PARTIAL");
    expect(balanceDue(30000, entries)).toBe(5000);
    expect(
      derivePaymentStatus(30000, [{ kind: "PAYMENT", amount: 35000 }])
    ).toBe("PAID");
  });

  it("computes excess over balance", () => {
    expect(excessOverBalance(25000, 30000, [])).toBe(0);
    expect(
      excessOverBalance(25000, 30000, [{ kind: "PAYMENT", amount: 10000 }])
    ).toBe(5000);
  });
});
