import { FlightEndpoint, FlightOffer, FlightQuery, FlightSearchResult } from "@/types/flights";
import { flightAirlines } from "@/data/flights";
import { airportCity, airportName } from "@/lib/flights/airports";
import { DISPLAY_CURRENCY, getUsdRates, toUsd } from "@/lib/flights/currency";
import { buildDemoResult } from "@/lib/flights/demo";
import { durationFromIso } from "@/lib/flights/format";

const DEFAULT_API_URL = "https://api.duffel.com";
const DUFFEL_VERSION = "v2";

/** Duffel can return hundreds of offers; keep the cheapest slice for the UI. */
const MAX_OFFERS = 100;

type DuffelConfig = { token: string; baseUrl: string };

type DuffelPlace = {
  iata_code?: string;
  name?: string;
  city_name?: string;
  type?: string;
};

type DuffelSegment = {
  origin?: DuffelPlace;
  destination?: DuffelPlace;
  departing_at?: string;
  arriving_at?: string;
  duration?: string;
  marketing_carrier?: { iata_code?: string; name?: string };
  origin_terminal?: string;
  destination_terminal?: string;
};

type DuffelSlice = {
  duration?: string;
  segments?: DuffelSegment[];
};

type DuffelOffer = {
  id?: string;
  total_amount?: string;
  total_currency?: string;
  owner?: { iata_code?: string; name?: string };
  slices?: DuffelSlice[];
};

type DuffelResponse = {
  data?: { offers?: DuffelOffer[] };
  errors?: { message?: string; title?: string }[];
};

const airlineIndex = new Map(flightAirlines.map((a) => [a.code, a]));

function readConfig(): DuffelConfig | null {
  const token = process.env.DUFFEL_ACCESS_TOKEN?.trim();
  if (!token) return null;
  const baseUrl = (
    process.env.DUFFEL_API_URL?.trim() || DEFAULT_API_URL
  ).replace(/\/+$/, "");
  return { token, baseUrl };
}

/** Duffel wants lowercase cabin class ids. */
function cabinClassFor(query: FlightQuery): string {
  return query.travelClass.toLowerCase();
}

function buildSlices(query: FlightQuery) {
  const slices = [
    {
      origin: query.origin,
      destination: query.destination,
      departure_date: query.departureDate,
    },
  ];

  if (query.returnDate) {
    slices.push({
      origin: query.destination,
      destination: query.origin,
      departure_date: query.returnDate,
    });
  }

  return slices;
}

/** Duffel requires an age for child and infant passengers. */
function buildPassengers(query: FlightQuery) {
  const passengers: { type: string; age?: number }[] = [];

  for (let i = 0; i < query.adults; i += 1) {
    passengers.push({ type: "adult" });
  }
  for (let i = 0; i < query.children; i += 1) {
    passengers.push({ type: "child", age: 8 });
  }
  for (let i = 0; i < query.infants; i += 1) {
    passengers.push({ type: "infant", age: 1 });
  }

  return passengers;
}

function toEndpoint(
  place: DuffelPlace | undefined,
  at: string | undefined,
  terminal: string | undefined,
): FlightEndpoint | null {
  const code = place?.iata_code;
  if (!code || !at) return null;

  return {
    code,
    city: place.city_name ?? airportCity(code),
    airport: place.name ?? airportName(code),
    terminal,
    time: at.slice(11, 16),
    date: at.slice(0, 10),
  };
}

function normalizeOffers(
  payload: DuffelResponse,
  query: FlightQuery,
): FlightOffer[] {
  const rows = payload.data?.offers ?? [];

  return rows.flatMap((offer, index) => {
    const slice = offer.slices?.[0];
    const segments = slice?.segments ?? [];
    if (segments.length === 0) return [];

    const first = segments[0];
    const last = segments[segments.length - 1];

    const departure = toEndpoint(
      first.origin,
      first.departing_at,
      first.origin_terminal,
    );
    const arrival = toEndpoint(
      last.destination,
      last.arriving_at,
      last.destination_terminal,
    );
    if (!departure || !arrival) return [];

    const price = Number(offer.total_amount ?? 0);
    if (!Number.isFinite(price) || price <= 0) return [];

    const carrierCode =
      offer.owner?.iata_code ?? first.marketing_carrier?.iata_code ?? "";

    const airlineName =
      offer.owner?.name ??
      first.marketing_carrier?.name ??
      airlineIndex.get(carrierCode)?.name ??
      carrierCode;

    return [
      {
        id: String(offer.id ?? index),
        airlineCode: carrierCode,
        airlineName,
        price,
        currency: offer.total_currency ?? query.currency,
        durationMinutes: durationFromIso(slice?.duration ?? first.duration),
        stops: Math.max(0, segments.length - 1),
        stopAirports: segments
          .slice(1)
          .map((segment) => segment.origin?.iata_code)
          .filter((code): code is string => Boolean(code)),
        departure,
        arrival,
      },
    ];
  });
}

/** Provider result in its native currency, before display conversion. */
async function requestOffers(
  query: FlightQuery,
): Promise<FlightSearchResult> {
  const config = readConfig();

  if (!config) {
    return buildDemoResult(query);
  }

  try {
    const params = new URLSearchParams({ return_offers: "true" });
    if (query.nonStop) params.set("max_connections", "0");

    const response = await fetch(
      `${config.baseUrl}/air/offer_requests?${params.toString()}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.token}`,
          "Duffel-Version": DUFFEL_VERSION,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          data: {
            slices: buildSlices(query),
            passengers: buildPassengers(query),
            cabin_class: cabinClassFor(query),
          },
        }),
        cache: "no-store",
      },
    );

    const payload = (await response.json()) as DuffelResponse;

    if (!response.ok) {
      const reason =
        payload.errors?.[0]?.message ??
        payload.errors?.[0]?.title ??
        `Duffel request failed (HTTP ${response.status})`;
      throw new Error(reason);
    }

    const allOffers = normalizeOffers(payload, query);

    if (allOffers.length === 0) {
      return {
        source: "duffel",
        query,
        offers: [],
        count: 0,
        currency: query.currency,
        notice:
          "No flights found for this route and date. Try different dates, nearby airports, or fewer stops.",
      };
    }

    return {
      source: "duffel",
      query,
      offers: allOffers,
      count: allOffers.length,
      currency: allOffers[0].currency,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Flight search failed";
    return buildDemoResult(query, `${message}. Showing sample results instead.`);
  }
}

export async function searchFlightOffers(
  query: FlightQuery,
): Promise<FlightSearchResult> {
  const result = await requestOffers(query);

  if (result.offers.length === 0) {
    return { ...result, currency: DISPLAY_CURRENCY };
  }

  // Duffel returns fares in the airline's currency; convert them for display.
  const rates = await getUsdRates();
  const converted = result.offers.flatMap((offer) => {
    const amount = toUsd(offer.price, offer.currency, rates);
    return amount === null
      ? []
      : [
          {
            ...offer,
            price: Math.round(amount * 100) / 100,
            currency: DISPLAY_CURRENCY,
          },
        ];
  });

  const priced = converted.length > 0 ? converted : result.offers;

  return {
    ...result,
    offers: [...priced].sort((a, b) => a.price - b.price).slice(0, MAX_OFFERS),
    count: result.count,
    currency: DISPLAY_CURRENCY,
  };
}
