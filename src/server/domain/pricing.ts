import type { Currency } from "@/config/currency";
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_TRAVELLERS,
} from "@/config/booking";

export interface TripPricingRecord {
  prices: ReadonlyArray<{
    currency: Currency;
    adult: number;
    child: number;
  }>;
}

export interface DeparturePricingRecord {
  priceOverrides?: unknown;
}

export interface PricePair {
  adult: number;
  child: number;
}

export interface CalculateTotalInput {
  adults: number;
  children: number;
  trip: TripPricingRecord;
  departure?: DeparturePricingRecord | null;
  currency: Currency;
}

export interface BookingTotal {
  currency: Currency;
  adultPrice: number;
  childPrice: number;
  adults: number;
  children: number;
  adultSubtotal: number;
  childSubtotal: number;
  total: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function parsePriceOverrides(
  value: unknown
): Partial<Record<Currency, number>> | null {
  if (!isRecord(value)) return null;
  const result: Partial<Record<Currency, number>> = {};
  for (const currency of ["INR", "JPY"] as const) {
    const amount = value[currency];
    if (typeof amount === "number" && Number.isFinite(amount) && amount >= 0) {
      result[currency] = amount;
    }
  }
  return Object.keys(result).length > 0 ? result : null;
}

export function roundWhole(value: number): number {
  return Math.round(value);
}

export function priceFor(
  trip: TripPricingRecord,
  departure: DeparturePricingRecord | null | undefined,
  currency: Currency
): PricePair {
  const tripPrice = trip.prices.find((price) => price.currency === currency);
  if (!tripPrice) {
    throw new Error(`No price configured for ${currency}.`);
  }

  if (tripPrice.adult < 0 || tripPrice.child < 0) {
    throw new Error(`Invalid price configured for ${currency}.`);
  }

  const overrides = parsePriceOverrides(departure?.priceOverrides);
  const override = overrides?.[currency];

  if (override !== undefined) {
    const adult = roundWhole(Math.max(0, override));
    const ratio = tripPrice.adult > 0 ? tripPrice.child / tripPrice.adult : 0;
    const child = roundWhole(Math.max(0, adult * ratio));
    return { adult, child };
  }

  return {
    adult: roundWhole(tripPrice.adult),
    child: roundWhole(tripPrice.child),
  };
}

export function calculateTotal({
  adults,
  children,
  trip,
  departure,
  currency,
}: CalculateTotalInput): BookingTotal {
  if (!Number.isInteger(adults) || adults < 1 || adults > MAX_ADULTS) {
    throw new Error(`Adults must be between 1 and ${MAX_ADULTS}.`);
  }
  if (!Number.isInteger(children) || children < 0 || children > MAX_CHILDREN) {
    throw new Error(`Children must be between 0 and ${MAX_CHILDREN}.`);
  }
  if (adults + children > MAX_TRAVELLERS) {
    throw new Error(`You can book up to ${MAX_TRAVELLERS} travellers at once.`);
  }

  const { adult: adultPrice, child: childPrice } = priceFor(
    trip,
    departure,
    currency
  );
  const adultSubtotal = roundWhole(adults * adultPrice);
  const childSubtotal = roundWhole(children * childPrice);

  return {
    currency,
    adultPrice,
    childPrice,
    adults,
    children,
    adultSubtotal,
    childSubtotal,
    total: roundWhole(adultSubtotal + childSubtotal),
  };
}
