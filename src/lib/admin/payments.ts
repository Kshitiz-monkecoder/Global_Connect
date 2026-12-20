import type { Prisma } from "@prisma/client";
import { z } from "zod";
import type { Currency } from "@/config/currency";
import type {
  AdminPaymentKind,
  AdminPaymentMethod,
} from "@/types/admin-payments";

export const PAYMENT_PAGE_SIZE = 12;

export const PAYMENT_METHOD_OPTIONS: Array<{
  value: AdminPaymentMethod;
  label: string;
}> = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "CARD", label: "Card" },
  { value: "OTHER", label: "Other" },
];

export const PAYMENT_METHOD_LABELS: Record<AdminPaymentMethod, string> = {
  CASH: "Cash",
  UPI: "UPI",
  BANK_TRANSFER: "Bank transfer",
  CARD: "Card",
  OTHER: "Other",
};

export const PAYMENT_KIND_OPTIONS: Array<{
  value: AdminPaymentKind;
  label: string;
}> = [
  { value: "PAYMENT", label: "Payment" },
  { value: "REFUND", label: "Refund" },
];

export const REFUND_REASONS = [
  "Customer cancellation",
  "Duplicate payment",
  "Service issue",
  "Goodwill",
  "Other",
] as const;

export const PAYMENT_CHART_COLORS: Record<string, string> = {
  CASH: "#10b981",
  UPI: "#3b82f6",
  BANK_TRANSFER: "#8b5cf6",
  CARD: "#f59e0b",
  OTHER: "#94a3b8",
};

const dateString = z
  .string()
  .trim()
  .refine((value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid date");

export const adminPaymentListSchema = z.object({
  q: z.string().trim().max(120).catch("").default(""),
  method: z
    .enum(["CASH", "UPI", "BANK_TRANSFER", "CARD", "OTHER", ""])
    .catch("")
    .default(""),
  kind: z.enum(["PAYMENT", "REFUND", ""]).catch("").default(""),
  dateFrom: z.union([dateString, z.literal("")]).catch("").default(""),
  dateTo: z.union([dateString, z.literal("")]).catch("").default(""),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});

export type AdminPaymentListParams = z.infer<typeof adminPaymentListSchema>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseAdminPaymentListParams(
  raw: Record<string, string | string[] | undefined>
): AdminPaymentListParams {
  const candidate = {
    q: firstParam(raw.q),
    method: firstParam(raw.method),
    kind: firstParam(raw.kind),
    dateFrom: firstParam(raw.dateFrom),
    dateTo: firstParam(raw.dateTo),
    page: firstParam(raw.page),
  };
  const parsed = adminPaymentListSchema.safeParse(candidate);
  return parsed.success
    ? parsed.data
    : { q: "", method: "", kind: "", dateFrom: "", dateTo: "", page: 1 };
}

export function parseChartCurrency(
  value: string | string[] | undefined
): Currency {
  const raw = firstParam(value);
  return raw === "JPY" ? "JPY" : "INR";
}

function dateStart(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateEndExclusive(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + 1);
  return date;
}

export function buildAdminPaymentWhere(
  params: Pick<AdminPaymentListParams, "q" | "method" | "kind" | "dateFrom" | "dateTo">
): Prisma.PaymentWhereInput {
  const where: Prisma.PaymentWhereInput = {};
  if (params.q) {
    where.OR = [
      { reference: { contains: params.q, mode: "insensitive" } },
      {
        booking: {
          OR: [
            { ref: { contains: params.q, mode: "insensitive" } },
            { contactName: { contains: params.q, mode: "insensitive" } },
            { contactEmail: { contains: params.q, mode: "insensitive" } },
          ],
        },
      },
    ];
  }
  if (params.method) {
    where.method = params.method as Prisma.PaymentWhereInput["method"];
  }
  if (params.kind) {
    where.kind = params.kind as Prisma.PaymentWhereInput["kind"];
  }
  const from = dateStart(params.dateFrom);
  const to = dateEndExclusive(params.dateTo);
  if (from || to) {
    where.paidAt = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lt: to } : {}),
    };
  }
  return where;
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
      .number({ message: label })
      .int(label)
      .min(min, label)
      .max(max, label)
  );

export const recordPaymentSchema = z.object({
  bookingId: z.string().uuid("Select a booking first"),
  currency: z.enum(["INR", "JPY"]).optional(),
  amount: wholeNumber("Enter a payment amount", 1, 500_000_000),
  method: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CARD", "OTHER"]),
  reference: z.string().trim().max(120, "Reference is too long").optional().default(""),
  note: z.string().trim().max(500, "Note is too long").optional().default(""),
  paidAt: z.string().trim().optional().default(""),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

export const recordRefundSchema = z
  .object({
    bookingId: z.string().uuid("Invalid booking"),
    amount: wholeNumber("Enter a refund amount", 1, 500_000_000),
    reason: z
      .string()
      .trim()
      .min(2, "Choose or enter a refund reason")
      .max(300, "Reason is too long"),
    method: z
      .enum(["CASH", "UPI", "BANK_TRANSFER", "CARD", "OTHER"])
      .optional(),
    reference: z.string().trim().max(120, "Reference is too long").optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.reason) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "Choose or enter a refund reason",
      });
    }
  });

export type RecordRefundInput = z.infer<typeof recordRefundSchema>;

export const bookingRefLookupSchema = z
  .string()
  .trim()
  .min(2, "Enter a booking reference")
  .max(40, "Enter a valid booking reference");
