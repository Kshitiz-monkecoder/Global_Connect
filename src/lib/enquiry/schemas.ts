import { z } from "zod";

export const PLAN_COUNTRIES = ["India", "Japan", "Both"] as const;
export const PLAN_TRIP_LENGTHS = [
  "3–4 days",
  "5–7 days",
  "8–10 days",
  "11+ days",
] as const;
export const PLAN_INTERESTS = [
  "Culture & heritage",
  "Food",
  "Nature & wildlife",
  "Adventure",
  "Beach & islands",
  "Rail journeys",
  "Wellness",
  "Shopping",
  "Photography",
] as const;

const spamFields = {
  website: z.string().trim().max(200).optional().or(z.literal("")),
  startedAt: z.coerce.number().int().positive(),
};

const contactFields = {
  name: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(80, "Name is too long."),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address.")
    .max(254, "Email is too long."),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(2000, "Message must be 2000 characters or fewer."),
  ...spamFields,
};

export const contactEnquirySchema = z.object({
  ...contactFields,
  topic: z.string().trim().min(1, "Choose a topic.").max(120),
});

export const tripEnquirySchema = z.object({
  ...contactFields,
  tripId: z.string().uuid("This trip is invalid."),
});

export const planEnquirySchema = z.object({
  ...contactFields,
  country: z.enum(PLAN_COUNTRIES, {
    message: "Choose a country.",
  }),
  month: z.string().trim().max(20).optional().or(z.literal("")),
  tripLength: z.string().trim().min(1, "Choose a trip length.").max(40),
  currency: z.enum(["INR", "JPY"]),
  budgetBand: z.string().trim().min(1, "Choose a budget range.").max(120),
  travellers: z.coerce
    .number()
    .int("Enter the number of travellers.")
    .min(1, "Enter at least 1 traveller.")
    .max(20, "Please contact us for more than 20 travellers."),
  interests: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
});

export const enquirySchema = z.discriminatedUnion("source", [
  contactEnquirySchema.extend({ source: z.literal("CONTACT") }),
  tripEnquirySchema.extend({ source: z.literal("TRIP") }),
  planEnquirySchema.extend({ source: z.literal("PLAN") }),
]);

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address.")
    .max(254, "Email is too long."),
  ...spamFields,
});

export type ContactEnquiryInput = z.input<typeof contactEnquirySchema>;
export type TripEnquiryInput = z.input<typeof tripEnquirySchema>;
export type PlanEnquiryInput = z.input<typeof planEnquirySchema>;
export type NewsletterInput = z.input<typeof newsletterSchema>;
