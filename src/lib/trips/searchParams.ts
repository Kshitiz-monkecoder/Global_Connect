import { z } from "zod";
import { DURATION_BAND_IDS, MONTHS, TRIP_SORT_IDS } from "@/lib/trips/filters";

function single(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

export const tripSearchSchema = z.object({
  country: z.preprocess(
    single,
    z.enum(["india", "japan"]).optional().catch(undefined)
  ),
  q: z.preprocess(single, z.string().max(80).optional().catch(undefined)),
  duration: z.preprocess(
    single,
    z.enum(DURATION_BAND_IDS).optional().catch(undefined)
  ),
  budget: z.preprocess(single, z.string().max(40).optional().catch(undefined)),
  theme: z.preprocess(single, z.string().max(60).optional().catch(undefined)),
  month: z.preprocess(single, z.enum(MONTHS).optional().catch(undefined)),
  rating: z.preprocess(
    single,
    z.coerce.number().min(0).max(5).optional().catch(undefined)
  ),
  sort: z.preprocess(
    single,
    z.enum(TRIP_SORT_IDS).catch("recommended")
  ),
  page: z.preprocess(single, z.coerce.number().int().min(1).catch(1)),
});

export type TripSearch = z.infer<typeof tripSearchSchema>;

export const defaultTripSearch: TripSearch = {
  sort: "recommended",
  page: 1,
};

export function parseTripSearchParams(input: unknown): TripSearch {
  const result = tripSearchSchema.safeParse(input ?? {});
  if (!result.success) return defaultTripSearch;
  return result.data;
}
