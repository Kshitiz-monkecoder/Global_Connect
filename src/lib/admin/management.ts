import { z } from "zod";

export const ADMIN_PAGE_SIZE = 12;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function firstQueryParam(
  value: string | string[] | undefined
): string | undefined {
  return firstParam(value);
}

export const usersListSchema = z.object({
  q: z.string().trim().max(120).catch("").default(""),
  role: z.enum(["", "user", "admin"]).catch("").default(""),
  status: z.enum(["", "active", "disabled"]).catch("").default(""),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});
export type UsersListParams = z.infer<typeof usersListSchema>;

export function parseUsersListParams(
  raw: Record<string, string | string[] | undefined>
): UsersListParams {
  const parsed = usersListSchema.safeParse({
    q: firstParam(raw.q),
    role: firstParam(raw.role),
    status: firstParam(raw.status),
    page: firstParam(raw.page),
  });
  return parsed.success
    ? parsed.data
    : { q: "", role: "", status: "", page: 1 };
}

export const enquiriesListSchema = z.object({
  status: z
    .enum(["", "NEW", "IN_PROGRESS", "RESOLVED"])
    .catch("")
    .default(""),
  source: z.enum(["", "CONTACT", "TRIP", "PLAN"]).catch("").default(""),
  q: z.string().trim().max(120).catch("").default(""),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});
export type EnquiriesListParams = z.infer<typeof enquiriesListSchema>;

export function parseEnquiriesListParams(
  raw: Record<string, string | string[] | undefined>
): EnquiriesListParams {
  const parsed = enquiriesListSchema.safeParse({
    status: firstParam(raw.status),
    source: firstParam(raw.source),
    q: firstParam(raw.q),
    page: firstParam(raw.page),
  });
  return parsed.success
    ? parsed.data
    : { status: "", source: "", q: "", page: 1 };
}

export const newsletterListSchema = z.object({
  q: z.string().trim().max(120).catch("").default(""),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});
export type NewsletterListParams = z.infer<typeof newsletterListSchema>;

export function parseNewsletterListParams(
  raw: Record<string, string | string[] | undefined>
): NewsletterListParams {
  const parsed = newsletterListSchema.safeParse({
    q: firstParam(raw.q),
    page: firstParam(raw.page),
  });
  return parsed.success ? parsed.data : { q: "", page: 1 };
}

export const reviewsListSchema = z.object({
  status: z
    .enum(["", "PENDING", "APPROVED", "HIDDEN"])
    .catch("")
    .default(""),
  q: z.string().trim().max(120).catch("").default(""),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});
export type ReviewsListParams = z.infer<typeof reviewsListSchema>;

export function parseReviewsListParams(
  raw: Record<string, string | string[] | undefined>
): ReviewsListParams {
  const parsed = reviewsListSchema.safeParse({
    status: firstParam(raw.status),
    q: firstParam(raw.q),
    page: firstParam(raw.page),
  });
  return parsed.success ? parsed.data : { status: "", q: "", page: 1 };
}

export const userRoleSchema = z.object({
  userId: z.string().uuid("Invalid user"),
  role: z.enum(["user", "admin"]),
});
export type UserRoleInput = z.infer<typeof userRoleSchema>;

export const userActiveSchema = z.object({
  userId: z.string().uuid("Invalid user"),
  isActive: z.boolean(),
});
export type UserActiveInput = z.infer<typeof userActiveSchema>;

export const enquiryUpdateSchema = z.object({
  id: z.string().uuid("Invalid enquiry"),
  status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED"]).optional(),
  adminNotes: z
    .string()
    .trim()
    .max(4000, "Internal notes must be 4000 characters or fewer")
    .optional(),
});
export type EnquiryUpdateInput = z.infer<typeof enquiryUpdateSchema>;

export const reviewStatusSchema = z.object({
  id: z.string().uuid("Invalid review"),
  action: z.enum(["approve", "hide", "restore"]),
});
export type ReviewStatusInput = z.infer<typeof reviewStatusSchema>;
