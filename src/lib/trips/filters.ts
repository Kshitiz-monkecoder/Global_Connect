export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type Month = (typeof MONTHS)[number];

export const DURATION_BANDS = [
  { id: "1-3", label: "1\u20133 Nights", min: 1, max: 3 },
  { id: "4-6", label: "4\u20136 Nights", min: 4, max: 6 },
  { id: "7-9", label: "7\u20139 Nights", min: 7, max: 9 },
  { id: "10+", label: "10+ Nights", min: 10, max: null },
] as const;

export const DURATION_BAND_IDS = ["1-3", "4-6", "7-9", "10+"] as const;
export type DurationBandId = (typeof DURATION_BAND_IDS)[number];

export const TRIP_SORTS = [
  { id: "recommended", label: "Recommended" },
  { id: "price-asc", label: "Price \u2191" },
  { id: "price-desc", label: "Price \u2193" },
  { id: "rating", label: "Highest rated" },
  { id: "shortest", label: "Shortest" },
] as const;

export const TRIP_SORT_IDS = [
  "recommended",
  "price-asc",
  "price-desc",
  "rating",
  "shortest",
] as const;
export type TripSortId = (typeof TRIP_SORT_IDS)[number];

export const TRIP_PAGE_SIZE = 12;
export const DEFAULT_TRIP_SORT: TripSortId = "recommended";

export const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "4", label: "4.0 & above" },
  { value: "4.5", label: "4.5 & above" },
] as const;
