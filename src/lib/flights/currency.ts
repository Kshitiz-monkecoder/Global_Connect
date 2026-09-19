/**
 * Duffel returns fares in the operating airline's currency and its offer-request
 * API has no currency parameter, so prices are converted for display.
 *
 * Rates come from frankfurter.dev (ECB reference rates, no API key required) and
 * are cached in memory for an hour. `FALLBACK_USD_RATES` is only used when the
 * rates endpoint is unreachable or does not quote a currency.
 */
export const DISPLAY_CURRENCY = "USD";

/** USD per 1 unit of the listed currency. */
const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 1.09,
  GBP: 1.27,
  INR: 0.0104,
  AED: 0.272,
  QAR: 0.275,
  SAR: 0.267,
  SGD: 0.74,
  AUD: 0.66,
  CAD: 0.73,
  CHF: 1.12,
  JPY: 0.0064,
  THB: 0.028,
  MYR: 0.22,
  HKD: 0.128,
  CNY: 0.14,
  ZAR: 0.055,
  TRY: 0.029,
};

const RATES_URL = "https://api.frankfurter.dev/v1/latest?base=USD";
const CACHE_TTL_MS = 60 * 60 * 1000;
const RETRY_TTL_MS = 5 * 60 * 1000;

let cache: { rates: Record<string, number>; expiresAt: number } | null = null;

export async function getUsdRates(): Promise<Record<string, number>> {
  if (cache && cache.expiresAt > Date.now()) {
    return cache.rates;
  }

  try {
    const response = await fetch(RATES_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      throw new Error(`FX rates request failed (HTTP ${response.status})`);
    }

    const payload = (await response.json()) as {
      rates?: Record<string, number>;
    };

    // The endpoint quotes "1 USD = X units", so invert to get USD per unit.
    const rates: Record<string, number> = { ...FALLBACK_USD_RATES };
    for (const [code, perUsd] of Object.entries(payload.rates ?? {})) {
      const value = Number(perUsd);
      if (Number.isFinite(value) && value > 0) {
        rates[code.toUpperCase()] = 1 / value;
      }
    }

    cache = { rates, expiresAt: Date.now() + CACHE_TTL_MS };
    return rates;
  } catch {
    cache = { rates: FALLBACK_USD_RATES, expiresAt: Date.now() + RETRY_TTL_MS };
    return FALLBACK_USD_RATES;
  }
}

/** Returns the amount in USD, or null when no rate is known for the currency. */
export function toUsd(
  amount: number,
  from: string,
  rates: Record<string, number>,
): number | null {
  const code = from.toUpperCase();
  if (code === DISPLAY_CURRENCY) return amount;

  const rate = rates[code];
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return amount * rate;
}
