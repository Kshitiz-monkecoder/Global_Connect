import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";

export interface TripTranslationPayload {
  title?: string;
  route?: string;
  summary?: string;
  about?: string;
  highlights?: Array<{ icon?: string; label: string }>;
  itinerary?: Array<{
    day?: string | number;
    title?: string;
    description?: string;
    overnight?: string;
    image?: string;
  }>;
  inclusions?: string[];
  exclusions?: string[];
  faqs?: Array<{ question: string; answer: string }>;
}

function asPayload(value: unknown): TripTranslationPayload | null {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as TripTranslationPayload;
}

export async function getTripTranslation(
  tripId: string,
  locale: "ja" | "en" = "ja"
): Promise<TripTranslationPayload | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const rows = await getPrisma().$queryRaw<{ payload: unknown }[]>`
      select payload
      from public.trip_translations
      where trip_id = cast(${tripId} as uuid) and locale = ${locale}
      limit 1
    `;
    return rows[0] ? asPayload(rows[0].payload) : null;
  } catch {
    return null;
  }
}
