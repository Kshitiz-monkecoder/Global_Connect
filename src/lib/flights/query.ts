import { FlightCabinClass, FlightQuery } from "@/types/flights";
import { addDays, toIsoDate } from "@/lib/flights/format";

const CABIN_CLASSES: FlightCabinClass[] = [
  "ECONOMY",
  "PREMIUM_ECONOMY",
  "BUSINESS",
  "FIRST",
];

function clampInt(
  value: string | null,
  min: number,
  max: number,
  fallback: number,
): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function buildDefaultFlightQuery(now: Date = new Date()): FlightQuery {
  const departure = addDays(now, 30);
  return {
    origin: "DEL",
    destination: "ATH",
    departureDate: toIsoDate(departure),
    returnDate: toIsoDate(addDays(departure, 7)),
    adults: 1,
    children: 0,
    infants: 0,
    travelClass: "ECONOMY",
    nonStop: false,
    currency: "INR",
  };
}

export function flightQueryToParams(query: FlightQuery): URLSearchParams {
  const params = new URLSearchParams();
  params.set("origin", query.origin);
  params.set("destination", query.destination);
  params.set("departureDate", query.departureDate);
  if (query.returnDate) params.set("returnDate", query.returnDate);
  params.set("adults", String(query.adults));
  params.set("children", String(query.children));
  params.set("infants", String(query.infants));
  params.set("travelClass", query.travelClass);
  params.set("nonStop", String(query.nonStop));
  params.set("currency", query.currency);
  return params;
}

export function flightQueryFromParams(
  params: URLSearchParams,
  fallback: FlightQuery,
): FlightQuery {
  const cabin = params.get("travelClass")?.toUpperCase() as
    | FlightCabinClass
    | undefined;

  return {
    origin: (params.get("origin") ?? fallback.origin).toUpperCase().slice(0, 3),
    destination: (params.get("destination") ?? fallback.destination)
      .toUpperCase()
      .slice(0, 3),
    departureDate: params.get("departureDate") ?? fallback.departureDate,
    returnDate: params.get("returnDate") || undefined,
    adults: clampInt(params.get("adults"), 1, 9, fallback.adults),
    children: clampInt(params.get("children"), 0, 8, fallback.children),
    infants: clampInt(params.get("infants"), 0, 8, fallback.infants),
    travelClass: cabin && CABIN_CLASSES.includes(cabin) ? cabin : fallback.travelClass,
    nonStop: params.get("nonStop") === "true",
    currency: (params.get("currency") ?? fallback.currency).toUpperCase(),
  };
}

export function travellerSummary(query: FlightQuery): string {
  const total = query.adults + query.children + query.infants;
  return `${total} Traveller${total === 1 ? "" : "s"}`;
}

export function cabinLabel(query: FlightQuery): string {
  const labels: Record<FlightCabinClass, string> = {
    ECONOMY: "Economy",
    PREMIUM_ECONOMY: "Premium Economy",
    BUSINESS: "Business",
    FIRST: "First",
  };
  return labels[query.travelClass];
}
