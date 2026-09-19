import { flightAirports } from "@/data/flights";

const airportIndex = new Map(flightAirports.map((airport) => [airport.code, airport]));

export function airportCity(code: string): string {
  return airportIndex.get(code)?.city ?? code;
}

export function airportName(code: string): string {
  return airportIndex.get(code)?.airport ?? `${code} Airport`;
}

export function airportCountry(code: string): string {
  return airportIndex.get(code)?.country ?? "";
}
