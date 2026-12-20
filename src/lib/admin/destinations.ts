import { z } from "zod";

const imagePathSchema = z
  .string()
  .trim()
  .min(1, "Add an image")
  .max(500, "Image path is too long")
  .refine(
    (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
    "Enter a valid image path or URL"
  );

const sortOrderSchema = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return value;
      return Number(trimmed);
    }
    return value;
  },
  z
    .number({ message: "Enter a whole number" })
    .int("Enter a whole number")
    .min(0, "Sort order cannot be negative")
    .max(9999, "Sort order is too large")
);

export const countryUpdateSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  tagline: z
    .string()
    .trim()
    .min(2, "Add a short tagline")
    .max(160, "Tagline must be 160 characters or fewer"),
  description: z
    .string()
    .trim()
    .min(10, "Add a description")
    .max(4000, "Description must be 4000 characters or fewer"),
  bestTime: z
    .string()
    .trim()
    .min(2, "Add the best time to visit")
    .max(160, "Best time must be 160 characters or fewer"),
  visaNote: z
    .string()
    .trim()
    .min(2, "Add a visa note")
    .max(2000, "Visa note must be 2000 characters or fewer"),
  heroImage: imagePathSchema,
  cardImage: imagePathSchema,
  sortOrder: sortOrderSchema,
  isActive: z.boolean(),
});

export type CountryUpdateInput = z.infer<typeof countryUpdateSchema>;

export const countryActiveSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  isActive: z.boolean(),
});

export type CountryActiveInput = z.infer<typeof countryActiveSchema>;
