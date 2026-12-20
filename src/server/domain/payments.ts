export type PaymentLedgerKind = "PAYMENT" | "REFUND";
export type DerivedPaymentStatus = "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED";

export interface LedgerEntry {
  kind: PaymentLedgerKind;
  amount: number;
}

export function computeNetPaid(entries: ReadonlyArray<LedgerEntry>): number {
  return entries.reduce(
    (sum, entry) =>
      entry.kind === "PAYMENT" ? sum + entry.amount : sum - entry.amount,
    0
  );
}

export function derivePaymentStatus(
  totalAmount: number,
  entries: ReadonlyArray<LedgerEntry>
): DerivedPaymentStatus {
  const net = computeNetPaid(entries);
  const hasRefund = entries.some(
    (entry) => entry.kind === "REFUND" && entry.amount > 0
  );

  if (net <= 0) {
    return hasRefund ? "REFUNDED" : "UNPAID";
  }
  if (net >= totalAmount) return "PAID";
  return "PARTIAL";
}

export function balanceDue(
  totalAmount: number,
  entries: ReadonlyArray<LedgerEntry>
): number {
  return Math.max(0, totalAmount - computeNetPaid(entries));
}

export function excessOverBalance(
  amount: number,
  totalAmount: number,
  entries: ReadonlyArray<LedgerEntry>
): number {
  return Math.max(0, amount - balanceDue(totalAmount, entries));
}
