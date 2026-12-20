import { z } from "zod";
import type { Currency } from "@/config/currency";

export const DASHBOARD_RANGES = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom" },
] as const;

export type DashboardRangeId = (typeof DASHBOARD_RANGES)[number]["value"];
export type DashboardGranularity = "day" | "week";

const dateOnlySchema = z
  .string()
  .trim()
  .refine((value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid date");

export const dashboardParamsSchema = z.object({
  range: z.enum(["7d", "30d", "90d", "year", "custom"]).catch("30d").default("30d"),
  from: z.union([dateOnlySchema, z.literal("")]).catch("").default(""),
  to: z.union([dateOnlySchema, z.literal("")]).catch("").default(""),
  currency: z.enum(["INR", "JPY"]).catch("INR").default("INR"),
});

export interface DashboardParams {
  range: DashboardRangeId;
  from: string;
  to: string;
  currency: Currency;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseDashboardParams(
  raw: Record<string, string | string[] | undefined>
): DashboardParams {
  const parsed = dashboardParamsSchema.safeParse({
    range: firstParam(raw.range),
    from: firstParam(raw.from),
    to: firstParam(raw.to),
    currency: firstParam(raw.currency),
  });
  return parsed.success
    ? parsed.data
    : { range: "30d", from: "", to: "", currency: "INR" };
}

export function kolkataToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export function addDateOnly(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function diffDateOnly(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00.000Z`).getTime();
  const end = new Date(`${to}T00:00:00.000Z`).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function kolkataDateToUtc(date: string): Date {
  return new Date(`${date}T00:00:00+05:30`);
}

export interface DashboardBucket {
  key: string;
  label: string;
}

export interface ResolvedDashboardRange {
  range: DashboardRangeId;
  from: string;
  to: string;
  prevFrom: string;
  prevTo: string;
  days: number;
  granularity: DashboardGranularity;
  buckets: DashboardBucket[];
  startUtc: Date;
  endUtc: Date;
  prevStartUtc: Date;
  prevEndUtc: Date;
}

function bucketLabel(key: string): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  return `${day} ${month}`;
}

function mondayOf(date: string): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  const offset = (parsed.getUTCDay() + 6) % 7;
  parsed.setUTCDate(parsed.getUTCDate() - offset);
  return parsed.toISOString().slice(0, 10);
}

export function resolveDashboardRange(
  params: DashboardParams,
  now: Date = new Date()
): ResolvedDashboardRange {
  const today = kolkataToday(now);
  let range = params.range;
  let from: string;
  let to: string;

  if (range === "custom") {
    if (params.from && params.to && params.from <= params.to) {
      from = params.from;
      to = params.to;
    } else {
      range = "30d";
      from = addDateOnly(today, -29);
      to = today;
    }
  } else if (range === "7d") {
    from = addDateOnly(today, -6);
    to = today;
  } else if (range === "90d") {
    from = addDateOnly(today, -89);
    to = today;
  } else if (range === "year") {
    from = `${today.slice(0, 4)}-01-01`;
    to = today;
  } else {
    range = "30d";
    from = addDateOnly(today, -29);
    to = today;
  }

  let days = diffDateOnly(from, to) + 1;
  if (days > 366) {
    from = addDateOnly(to, -365);
    days = 366;
  }

  const prevTo = addDateOnly(from, -1);
  const prevFrom = addDateOnly(prevTo, -(days - 1));
  const granularity: DashboardGranularity = days <= 45 ? "day" : "week";

  const bucketKeys: string[] = [];
  if (granularity === "day") {
    for (let index = 0; index < days; index += 1) {
      bucketKeys.push(addDateOnly(from, index));
    }
  } else {
    const seen = new Set<string>();
    for (let index = 0; index < days; index += 1) {
      const monday = mondayOf(addDateOnly(from, index));
      if (!seen.has(monday)) {
        seen.add(monday);
        bucketKeys.push(monday);
      }
    }
  }

  return {
    range,
    from,
    to,
    prevFrom,
    prevTo,
    days,
    granularity,
    buckets: bucketKeys.map((key) => ({ key, label: bucketLabel(key) })),
    startUtc: kolkataDateToUtc(from),
    endUtc: kolkataDateToUtc(addDateOnly(to, 1)),
    prevStartUtc: kolkataDateToUtc(prevFrom),
    prevEndUtc: kolkataDateToUtc(addDateOnly(prevTo, 1)),
  };
}
