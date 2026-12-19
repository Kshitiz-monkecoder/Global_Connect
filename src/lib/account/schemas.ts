import { z } from "zod";
import { messages } from "@/lib/messages";

export const CANCELLATION_REASONS = [
  "Change of plans",
  "Found a better price",
  "Health",
  "Other",
] as const;

export type CancellationReason = (typeof CANCELLATION_REASONS)[number];

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(120, "Name is too long."),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
  preferredCurrency: z.enum(["INR", "JPY"]),
});

export const passwordChangeSchema = z
  .object({
    password: z.string().min(8, messages.auth.passwordTooShort()),
    confirmPassword: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: messages.auth.passwordMismatch(),
      });
    }
  });

export const cancelBookingSchema = z
  .object({
    ref: z.string().trim().min(3).max(40),
    reason: z.string().trim().min(1, "Choose a reason for cancelling."),
    otherReason: z.string().trim().max(300).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (
      !CANCELLATION_REASONS.includes(data.reason as CancellationReason)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "Choose a reason for cancelling.",
      });
    }
    if (
      data.reason === "Other" &&
      (data.otherReason ?? "").trim().length < 3
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["otherReason"],
        message: "Tell us a little more.",
      });
    }
  });

export const reviewSchema = z.object({
  ref: z.string().trim().min(3).max(40),
  rating: z.coerce
    .number()
    .int("Choose a star rating.")
    .min(1, "Choose a star rating.")
    .max(5, "Choose a star rating."),
  title: z
    .string()
    .trim()
    .max(120, "Title is too long.")
    .optional()
    .or(z.literal("")),
  body: z
    .string()
    .trim()
    .min(20, "Review must be at least 20 characters.")
    .max(1000, "Review must be 1000 characters or fewer."),
});
