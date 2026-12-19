export type Currency = "INR" | "JPY";

export interface BudgetBand {
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}

export interface CurrencyConfig {
  code: Currency;
  symbol: string;
  label: string;
  locale: string;
  budgetBands: BudgetBand[];
}

export const DEFAULT_CURRENCY: Currency = "INR";
export const DISPLAY_CURRENCY_COOKIE = "gc_currency";

export const CURRENCIES: Record<Currency, CurrencyConfig> = {
  INR: {
    code: "INR",
    symbol: "\u20b9",
    label: "Indian Rupee",
    locale: "en-IN",
    budgetBands: [
      { id: "inr-under-25k", label: "Under \u20b925,000", min: null, max: 25000 },
      {
        id: "inr-25k-50k",
        label: "\u20b925,000 \u2013 \u20b950,000",
        min: 25000,
        max: 50000,
      },
      {
        id: "inr-50k-1l",
        label: "\u20b950,000 \u2013 \u20b91,00,000",
        min: 50000,
        max: 100000,
      },
      {
        id: "inr-over-1l",
        label: "Over \u20b91,00,000",
        min: 100000,
        max: null,
      },
    ],
  },
  JPY: {
    code: "JPY",
    symbol: "\u00a5",
    label: "Japanese Yen",
    locale: "en-US",
    budgetBands: [
      { id: "jpy-under-50k", label: "Under \u00a550,000", min: null, max: 50000 },
      {
        id: "jpy-50k-100k",
        label: "\u00a550,000 \u2013 \u00a5100,000",
        min: 50000,
        max: 100000,
      },
      {
        id: "jpy-100k-200k",
        label: "\u00a5100,000 \u2013 \u00a5200,000",
        min: 100000,
        max: 200000,
      },
      {
        id: "jpy-over-200k",
        label: "Over \u00a5200,000",
        min: 200000,
        max: null,
      },
    ],
  },
};

export function isCurrency(value: unknown): value is Currency {
  return value === "INR" || value === "JPY";
}
