import { z } from "zod";
import type { Currency } from "@/config/currency";
import type { AdminTripPrice } from "@/types/admin-trips";

export const TRIP_THEMES = [
  "Honeymoon",
  "Family",
  "Adventure",
  "Culture",
  "Beach",
  "Luxury",
  "Wildlife",
  "Pilgrimage",
  "Snow",
] as const;

export const TRIP_MONTHS = [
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

export const TRIP_BADGES = [
  "Bestseller",
  "Popular",
  "New",
  "Value Deal",
] as const;

export const HIGHLIGHT_ICONS = [
  "Star",
  "MapPin",
  "Mountain",
  "Landmark",
  "Ship",
  "Car",
  "UtensilsCrossed",
  "Hotel",
  "Palmtree",
  "Binoculars",
  "Heart",
  "Award",
  "Train",
  "CableCar",
  "Ticket",
  "Users",
  "Clock",
  "Gem",
  "BedDouble",
  "Backpack",
] as const;

export const INCLUSION_SUGGESTIONS = [
  "Accommodation",
  "Daily breakfast",
  "Airport transfers",
  "Private vehicle with driver",
  "Sightseeing as per itinerary",
  "Entrance fees",
  "Travel insurance",
  "All meals",
];

export const EXCLUSION_SUGGESTIONS = [
  "Flights and train fares",
  "Lunch and dinner",
  "Personal expenses",
  "Visa fees",
  "Travel insurance",
  "Optional activities",
  "Anything not mentioned in inclusions",
];

export const TRIP_PAGE_SIZE = 12;

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 120);
}

export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function convertPriceBlock(
  block: AdminTripPrice,
  from: Currency,
  to: Currency,
  fxJpyPerInr: number
): AdminTripPrice {
  if (!Number.isFinite(fxJpyPerInr) || fxJpyPerInr <= 0) {
    return { adult: 0, child: 0, original: null };
  }
  if (from === to) return block;

  const factor =
    from === "INR" && to === "JPY" ? fxJpyPerInr : 1 / fxJpyPerInr;
  const step = to === "JPY" ? 100 : 10;
  const convert = (value: number) =>
    value > 0 ? roundTo(value * factor, step) : 0;

  return {
    adult: convert(block.adult),
    child: convert(block.child),
    original: block.original !== null ? convert(block.original) : null,
  };
}

const wholeNumber = (label: string, min: number, max: number) =>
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
      .number({ message: `Enter ${label}` })
      .int(`Enter ${label}`)
      .min(min, `Must be at least ${min}`)
      .max(max, `Must be ${max} or less`)
  );

const priceNumber = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return 0;
      return Number(trimmed);
    }
    return value;
  },
  z
    .number({ message: "Enter a whole number" })
    .int("Enter a whole number")
    .min(0, "Price cannot be negative")
    .max(500_000_000, "Price is too large")
);

const optionalPriceNumber = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return null;
    if (typeof value === "string") return Number(value.trim());
    return value;
  },
  z
    .number({ message: "Enter a whole number" })
    .int("Enter a whole number")
    .min(0, "Price cannot be negative")
    .max(500_000_000, "Price is too large")
    .nullable()
);

const priceBlockSchema = z
  .object({
    adult: priceNumber,
    child: priceNumber,
    original: optionalPriceNumber,
  })
  .superRefine((value, ctx) => {
    if (value.original !== null && value.original < value.adult) {
      ctx.addIssue({
        code: "custom",
        path: ["original"],
        message: "Original price must be at least the sale price",
      });
    }
  });

const optionalImagePath = z
  .string()
  .trim()
  .max(500, "Image path is too long")
  .refine(
    (value) =>
      value === "" || value.startsWith("/") || /^https?:\/\//i.test(value),
    "Enter a valid image path or URL"
  );

const nullableUrlOrPath = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return null;
    if (typeof value === "string") return value.trim();
    return value;
  },
  z
    .string()
    .max(500, "Brochure URL is too long")
    .refine(
      (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
      "Enter a valid brochure URL"
    )
    .nullable()
);

const offerEndsAtSchema = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return null;
    return value;
  },
  z
    .string()
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      "Enter a valid offer end date"
    )
    .nullable()
);

export const tripEditorSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Add a trip title")
    .max(160, "Title must be 160 characters or fewer"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Add a slug")
    .max(120, "Slug must be 120 characters or fewer")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and hyphens"
    ),
  countryId: z.string().trim().min(1, "Select a country"),
  route: z.string().trim().max(240, "Route is too long").default(""),
  summary: z
    .string()
    .trim()
    .max(160, "Summary must be 160 characters or fewer")
    .default(""),
  about: z
    .string()
    .trim()
    .max(8000, "About section is too long")
    .default(""),
  badge: z
    .union([z.enum(TRIP_BADGES), z.literal("")])
    .default(""),
  featured: z.boolean().default(false),
  themes: z
    .array(z.string().trim().min(1).max(40))
    .max(20, "Too many themes")
    .default([]),
  bestMonths: z.array(z.enum(TRIP_MONTHS)).max(12).default([]),
  nights: wholeNumber("whole nights", 0, 365).default(1),
  days: wholeNumber("whole days", 0, 366).default(2),
  prices: z.object({
    INR: priceBlockSchema,
    JPY: priceBlockSchema,
  }),
  heroImage: optionalImagePath.default(""),
  gallery: z
    .array(z.string().trim().min(1).max(500))
    .max(12, "Gallery can have at most 12 images")
    .default([]),
  brochureUrl: nullableUrlOrPath.default(null),
  offerEndsAt: offerEndsAtSchema.default(null),
  highlights: z
    .array(
      z.object({
        icon: z.string().trim().min(1).max(40),
        label: z.string().trim().min(1, "Add a highlight").max(160),
      })
    )
    .max(20, "Too many highlights")
    .default([]),
  itinerary: z
    .array(
      z.object({
        day: z.coerce.number().int().min(1).max(365),
        title: z.string().trim().min(1, "Add a day title").max(160),
        description: z.string().trim().max(4000).default(""),
        overnight: z.string().trim().max(120).default(""),
        image: z.string().trim().max(500).default(""),
      })
    )
    .max(60, "Too many itinerary days")
    .default([]),
  inclusions: z
    .array(z.string().trim().min(1, "Inclusion cannot be empty").max(300))
    .max(50, "Too many inclusions")
    .default([]),
  exclusions: z
    .array(z.string().trim().min(1, "Exclusion cannot be empty").max(300))
    .max(50, "Too many exclusions")
    .default([]),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1, "Add a question").max(300),
        answer: z.string().trim().min(1, "Add an answer").max(3000),
      })
    )
    .max(30, "Too many FAQs")
    .default([]),
});

export type TripEditorInput = z.infer<typeof tripEditorSchema>;

export const tripUpdateSchema = tripEditorSchema.extend({
  id: z.string().uuid("Invalid trip id"),
  updatedAt: z.string().min(1, "Reload the trip and try again"),
});

export type TripUpdateInput = z.infer<typeof tripUpdateSchema>;

export const slugCheckSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Add a slug")
    .max(120)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and hyphens"
    ),
  excludeId: z.string().uuid().optional(),
});

export const bulkSetStatusSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, "Select at least one trip").max(100),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});

export type BulkSetStatusInput = z.infer<typeof bulkSetStatusSchema>;

export const adminTripListSchema = z.object({
  q: z.string().trim().max(120).catch("").default(""),
  country: z.string().trim().max(80).catch("").default(""),
  status: z
    .enum(["DRAFT", "PUBLISHED", "ARCHIVED", ""])
    .catch("")
    .default(""),
  sort: z
    .enum(["updated", "created", "title", "status"])
    .catch("updated")
    .default("updated"),
  dir: z.enum(["asc", "desc"]).catch("desc").default("desc"),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});

export type AdminTripListParams = z.infer<typeof adminTripListSchema>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseAdminTripListParams(
  raw: Record<string, string | string[] | undefined>
): AdminTripListParams {
  const candidate = {
    q: firstParam(raw.q),
    country: firstParam(raw.country),
    status: firstParam(raw.status),
    sort: firstParam(raw.sort),
    dir: firstParam(raw.dir),
    page: firstParam(raw.page),
  };
  const parsed = adminTripListSchema.safeParse(candidate);
  return parsed.success
    ? parsed.data
    : { q: "", country: "", status: "", sort: "updated", dir: "desc", page: 1 };
}

export function toDateTimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
