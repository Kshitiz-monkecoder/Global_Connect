import { FlightOffer, FlightQuery, FlightSearchResult } from "@/types/flights";
import { flightAirlines } from "@/data/flights";
import { airportCity, airportName } from "@/lib/flights/airports";
import {
  addDays,
  dayOffsetForMinutes,
  minutesToTime,
  timeToMinutes,
  toIsoDate,
} from "@/lib/flights/format";

type DemoTemplate = {
  airlineCode: string;
  departureTime: string;
  durationMinutes: number;
  stops: number;
  hubs: string[];
  price: number;
  seatsLeft: number;
};

/** Hand-built sample offers used until real Duffel credentials are configured. */
const DEMO_TEMPLATES: DemoTemplate[] = [
  { airlineCode: "A3", departureTime: "09:50", durationMinutes: 530, stops: 1, hubs: ["IST"], price: 24950, seatsLeft: 9 },
  { airlineCode: "TK", departureTime: "06:45", durationMinutes: 460, stops: 1, hubs: ["IST"], price: 26850, seatsLeft: 7 },
  { airlineCode: "QR", departureTime: "02:10", durationMinutes: 570, stops: 1, hubs: ["DOH"], price: 28750, seatsLeft: 5 },
  { airlineCode: "EK", departureTime: "03:40", durationMinutes: 675, stops: 1, hubs: ["DXB"], price: 32450, seatsLeft: 4 },
  { airlineCode: "LH", departureTime: "12:30", durationMinutes: 505, stops: 1, hubs: ["FRA"], price: 25990, seatsLeft: 6 },
  { airlineCode: "EY", departureTime: "21:15", durationMinutes: 495, stops: 1, hubs: ["AUH"], price: 38450, seatsLeft: 3 },
  { airlineCode: "LX", departureTime: "07:15", durationMinutes: 555, stops: 1, hubs: ["ZRH"], price: 27650, seatsLeft: 8 },
  { airlineCode: "SQ", departureTime: "23:55", durationMinutes: 720, stops: 1, hubs: ["SIN"], price: 41250, seatsLeft: 2 },
  { airlineCode: "AI", departureTime: "05:05", durationMinutes: 540, stops: 1, hubs: ["IST"], price: 22910, seatsLeft: 9 },
  { airlineCode: "6E", departureTime: "16:20", durationMinutes: 620, stops: 2, hubs: ["DXB", "IST"], price: 20850, seatsLeft: 6 },
  { airlineCode: "AI", departureTime: "02:05", durationMinutes: 480, stops: 0, hubs: [], price: 38450, seatsLeft: 4 },
  { airlineCode: "6E", departureTime: "13:40", durationMinutes: 495, stops: 0, hubs: [], price: 29450, seatsLeft: 8 },
];

const CABIN_MULTIPLIER: Record<FlightQuery["travelClass"], number> = {
  ECONOMY: 1,
  PREMIUM_ECONOMY: 1.6,
  BUSINESS: 2.8,
  FIRST: 4.2,
};

const airlineIndex = new Map(flightAirlines.map((a) => [a.code, a]));

function airlineName(code: string): string {
  return airlineIndex.get(code)?.name ?? code;
}

function routeMultiplier(origin: string, destination: string): number {
  const key = `${origin}${destination}`;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 1000;
  }
  return 0.85 + (hash / 1000) * 0.4;
}

export function buildDemoOffers(query: FlightQuery): FlightOffer[] {
  const templates = query.nonStop
    ? DEMO_TEMPLATES.filter((t) => t.stops === 0)
    : DEMO_TEMPLATES;
  const usable = templates.length > 0 ? templates : DEMO_TEMPLATES;

  const departureDate = new Date(`${query.departureDate}T00:00:00Z`);
  const multiplier =
    routeMultiplier(query.origin, query.destination) *
    CABIN_MULTIPLIER[query.travelClass];

  return usable.map((template, index) => {
    const departureMinutes = timeToMinutes(template.departureTime);
    const arrivalMinutes = departureMinutes + template.durationMinutes;
    const arrivalDate = toIsoDate(
      addDays(departureDate, dayOffsetForMinutes(arrivalMinutes)),
    );

    return {
      id: `demo-${query.origin}-${query.destination}-${index}`,
      airlineCode: template.airlineCode,
      airlineName: airlineName(template.airlineCode),
      price: Math.round((template.price * multiplier) / 10) * 10,
      currency: query.currency,
      durationMinutes: template.durationMinutes,
      stops: template.stops,
      stopAirports: template.hubs,
      departure: {
        code: query.origin,
        city: airportCity(query.origin),
        airport: airportName(query.origin),
        terminal: "3",
        time: template.departureTime,
        date: query.departureDate,
      },
      arrival: {
        code: query.destination,
        city: airportCity(query.destination),
        airport: airportName(query.destination),
        terminal: "A",
        time: minutesToTime(arrivalMinutes),
        date: arrivalDate,
      },
      seatsLeft: template.seatsLeft,
    };
  });
}

export function buildDemoResult(
  query: FlightQuery,
  notice?: string,
): FlightSearchResult {
  const offers = buildDemoOffers(query);
  return {
    source: "demo",
    query,
    offers,
    count: offers.length,
    currency: query.currency,
    notice:
      notice ??
      "Live flight data is not configured yet, so these are sample results. Add your Duffel access token to .env.local to switch to real-time flights.",
  };
}
