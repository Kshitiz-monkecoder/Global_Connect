export type FlightCabinClass =
  | "ECONOMY"
  | "PREMIUM_ECONOMY"
  | "BUSINESS"
  | "FIRST";

export type FlightQuery = {
  origin: string; // IATA code
  destination: string; // IATA code
  departureDate: string; // yyyy-mm-dd
  returnDate?: string; // yyyy-mm-dd
  adults: number;
  children: number;
  infants: number;
  travelClass: FlightCabinClass;
  nonStop: boolean;
  currency: string;
};

export type FlightEndpoint = {
  code: string; // IATA code
  city: string;
  airport: string;
  terminal?: string;
  time: string; // HH:mm local
  date: string; // yyyy-mm-dd
};

export type FlightOffer = {
  id: string;
  airlineCode: string;
  airlineName: string;
  price: number;
  currency: string;
  durationMinutes: number;
  stops: number;
  stopAirports: string[];
  departure: FlightEndpoint;
  arrival: FlightEndpoint;
  seatsLeft?: number;
};

export type FlightSearchResult = {
  source: "duffel" | "demo";
  query: FlightQuery;
  offers: FlightOffer[];
  count: number;
  currency: string;
  notice?: string;
};

export type FlightAirport = {
  code: string;
  city: string;
  country: string;
  airport: string;
};

export type FlightAirline = {
  code: string;
  name: string;
  accent: string;
};

export type FlightSortId =
  | "recommended"
  | "price"
  | "duration"
  | "departure"
  | "arrival"
  | "airlines"
  | "picks";

export type FlightSortOption = {
  id: FlightSortId;
  label: string;
};

export type FlightsFilterState = {
  stops: number[];
  airlines: string[];
  priceMin: number;
  priceMax: number;
  departureFrom: number; // hour of day, 0-23
  departureTo: number; // hour of day, 1-24
};

export type FlightWhyBookPoint = {
  id: string;
  text: string;
  description: string;
  icon: string;
};
