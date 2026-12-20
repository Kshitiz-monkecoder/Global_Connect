import { z } from "zod";

export const WEEKDAY_OPTIONS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
] as const;

export type RepeatMode = "weekly" | "everyN" | "monthly";

export function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayDateOnly(now: Date = new Date()): string {
  return formatDateOnly(now);
}

export function addDaysDateOnly(date: Date, days: number): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days)
  );
}

export function addMonthsClamped(date: Date, months: number): Date {
  const targetMonthIndex = date.getUTCMonth() + months;
  const year = date.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const month = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(date.getUTCDate(), lastDay);
  return new Date(Date.UTC(year, month, day));
}

export function maxBulkUntilDate(startDate: string): string | null {
  const start = parseDateOnly(startDate);
  if (!start) return null;
  return formatDateOnly(addMonthsClamped(start, 12));
}

export interface BulkScheduleInput {
  startDate: string;
  untilDate: string;
  repeat: RepeatMode;
  weekdays?: number[];
  intervalDays?: number | null;
}

/**
 * Generates date-only strings for a bulk departure schedule. Never returns
 * dates before `today` or beyond 12 months from the start date.
 */
export function generateDepartureDates(
  schedule: BulkScheduleInput,
  today: string
): string[] {
  const start = parseDateOnly(schedule.startDate);
  const until = parseDateOnly(schedule.untilDate);
  const todayDate = parseDateOnly(today);
  if (!start || !until || !todayDate || until < start) return [];

  const maxUntil = addMonthsClamped(start, 12);
  if (until > maxUntil) return [];

  const minDate = start > todayDate ? start : todayDate;
  const results: string[] = [];

  if (schedule.repeat === "weekly") {
    const weekdays = new Set(schedule.weekdays ?? []);
    if (weekdays.size === 0) return [];
    for (
      let cursor = new Date(start);
      cursor <= until;
      cursor = addDaysDateOnly(cursor, 1)
    ) {
      if (weekdays.has(cursor.getUTCDay()) && cursor >= minDate) {
        results.push(formatDateOnly(cursor));
      }
    }
  } else if (schedule.repeat === "everyN") {
    const step = schedule.intervalDays ?? 0;
    if (!Number.isInteger(step) || step < 1) return [];
    for (
      let cursor = new Date(start);
      cursor <= until;
      cursor = addDaysDateOnly(cursor, step)
    ) {
      if (cursor >= minDate) results.push(formatDateOnly(cursor));
    }
  } else {
    const dayOfMonth = start.getUTCDate();
    const startYear = start.getUTCFullYear();
    const startMonth = start.getUTCMonth();
    for (let offset = 0; offset <= 13; offset += 1) {
      const targetMonthIndex = startMonth + offset;
      const year = startYear + Math.floor(targetMonthIndex / 12);
      const month = ((targetMonthIndex % 12) + 12) % 12;
      const candidate = new Date(Date.UTC(year, month, dayOfMonth));
      if (candidate.getUTCMonth() !== month) continue;
      if (candidate < start) continue;
      if (candidate > until) break;
      if (candidate >= minDate) results.push(formatDateOnly(candidate));
    }
  }

  return results.slice(0, 400);
}

const dateOnlySchema = z
  .string()
  .trim()
  .refine((value) => parseDateOnly(value) !== null, "Enter a valid date");

const wholeNumber = (min: number, max: number, message: string) =>
  z.preprocess(
    (value) => {
      if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) return value;
        return Number(trimmed);
      }
      return value;
    },
    z
      .number({ message })
      .int(message)
      .min(min, message)
      .max(max, `Must be ${max} or less`)
  );

const nullableOverride = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return null;
    if (typeof value === "string") return Number(value.trim());
    return value;
  },
  z
    .number({ message: "Enter a whole number" })
    .int("Enter a whole number")
    .min(1, "Override must be greater than 0")
    .max(500_000_000, "Override is too large")
    .nullable()
);

export const priceOverridesSchema = z
  .object({
    INR: nullableOverride.default(null),
    JPY: nullableOverride.default(null),
  })
  .transform((value) => {
    const overrides: { INR?: number; JPY?: number } = {};
    if (value.INR !== null) overrides.INR = value.INR;
    if (value.JPY !== null) overrides.JPY = value.JPY;
    return Object.keys(overrides).length > 0 ? overrides : null;
  });

export type PriceOverridesInput = z.infer<typeof priceOverridesSchema>;

export const departureCreateSchema = z.object({
  tripId: z.string().uuid("Invalid trip id"),
  startDate: dateOnlySchema,
  seatsTotal: wholeNumber(1, 1000, "Enter at least 1 seat"),
  priceOverrides: priceOverridesSchema.default(null),
});

export type DepartureCreateInput = z.infer<typeof departureCreateSchema>;

export const departureBulkCreateSchema = z
  .object({
    tripId: z.string().uuid("Invalid trip id"),
    startDate: dateOnlySchema,
    untilDate: dateOnlySchema,
    repeat: z.enum(["weekly", "everyN", "monthly"]),
    weekdays: z
      .array(z.number().int().min(0).max(6))
      .max(7)
      .default([]),
    intervalDays: z.preprocess(
      (value) => {
        if (value === "" || value === null || value === undefined) return null;
        if (typeof value === "string") return Number(value.trim());
        return value;
      },
      z
        .number({ message: "Enter the number of days" })
        .int("Enter the number of days")
        .min(1, "At least 1 day")
        .max(365, "Must be 365 days or less")
        .nullable()
    )
      .nullable()
      .default(null),
    seatsTotal: wholeNumber(1, 1000, "Enter at least 1 seat"),
    priceOverrides: priceOverridesSchema.default(null),
  })
  .superRefine((value, ctx) => {
    const start = parseDateOnly(value.startDate);
    const until = parseDateOnly(value.untilDate);
    if (!start || !until) return;

    if (until < start) {
      ctx.addIssue({
        code: "custom",
        path: ["untilDate"],
        message: "End date must be on or after the start date",
      });
    }
    const maxUntil = addMonthsClamped(start, 12);
    if (until > maxUntil) {
      ctx.addIssue({
        code: "custom",
        path: ["untilDate"],
        message: "Bulk add can cover at most 12 months",
      });
    }
    if (value.repeat === "weekly" && value.weekdays.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["weekdays"],
        message: "Pick at least one weekday",
      });
    }
    if (value.repeat === "everyN" && value.intervalDays === null) {
      ctx.addIssue({
        code: "custom",
        path: ["intervalDays"],
        message: "Enter the number of days between departures",
      });
    }
  });

export type DepartureBulkCreateInput = z.infer<typeof departureBulkCreateSchema>;

export const departureUpdateSchema = z.object({
  id: z.string().uuid("Invalid departure id"),
  seatsTotal: wholeNumber(1, 1000, "Enter at least 1 seat"),
  priceOverrides: priceOverridesSchema.default(null),
});

export type DepartureUpdateInput = z.infer<typeof departureUpdateSchema>;

export const departureStatusSchema = z.object({
  id: z.string().uuid("Invalid departure id"),
  status: z.enum(["OPEN", "CLOSED"]),
});

export type DepartureStatusInput = z.infer<typeof departureStatusSchema>;
