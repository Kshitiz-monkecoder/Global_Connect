import { NextRequest, NextResponse } from "next/server";
import { searchFlightOffers } from "@/lib/flights/duffel";
import {
  buildDefaultFlightQuery,
  flightQueryFromParams,
} from "@/lib/flights/query";

export const dynamic = "force-dynamic";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: NextRequest) {
  const query = flightQueryFromParams(
    request.nextUrl.searchParams,
    buildDefaultFlightQuery(),
  );

  if (query.origin === query.destination) {
    return NextResponse.json(
      { error: "Origin and destination must be different airports." },
      { status: 400 },
    );
  }

  if (!ISO_DATE.test(query.departureDate)) {
    return NextResponse.json(
      { error: "departureDate must be formatted as yyyy-mm-dd." },
      { status: 400 },
    );
  }

  const result = await searchFlightOffers(query);

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
