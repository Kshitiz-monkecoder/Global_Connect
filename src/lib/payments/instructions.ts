export interface PaymentInstructions {
  INR: string;
  JPY: string;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizePaymentInstructions(value: unknown): PaymentInstructions {
  if (typeof value === "string") {
    return { INR: value.trim(), JPY: value.trim() };
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { INR: "", JPY: "" };
  }
  const record = value as Record<string, unknown>;
  return {
    INR: asText(record.INR ?? record.inr),
    JPY: asText(record.JPY ?? record.jpy),
  };
}
