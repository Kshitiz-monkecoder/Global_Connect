import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { MAX_ADULTS, MAX_CHILDREN, MAX_SPECIAL_REQUESTS, MAX_TRAVELLERS, travellerKindForAge } from "@/config/booking";
import type {
  AdminBookingStatus,
  AdminPaymentMethod,
  AdminPaymentStatus,
} from "@/types/admin-bookings";

export const BOOKING_PAGE_SIZE = 12;

export const BOOKING_STATUS_OPTIONS: Array<{
  value: AdminBookingStatus;
  label: string;
}> = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const PAYMENT_STATUS_OPTIONS: Array<{
  value: AdminPaymentStatus;
  label: string;
}> = [
  { value: "UNPAID", label: "Unpaid" },
  { value: "PARTIAL", label: "Partial" },
  { value: "PAID", label: "Paid" },
  { value: "REFUNDED", label: "Refunded" },
];

export const PAYMENT_STATUS_LABELS: Record<AdminPaymentStatus, string> = {
  UNPAID: "Unpaid",
  PARTIAL: "Partial",
  PAID: "Paid",
  REFUNDED: "Refunded",
};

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

export const BOOKING_STATUS_LABELS: Record<AdminBookingStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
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

export const adminBookingListSchema = z.object({
  q: z.string().trim().max(120).catch("").default(""),
  status: z
    .enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", ""])
    .catch("")
    .default(""),
  paymentStatus: z
    .enum(["UNPAID", "PARTIAL", "PAID", "REFUNDED", ""])
    .catch("")
    .default(""),
  currency: z.enum(["INR", "JPY", ""]).catch("").default(""),
  country: z.string().trim().max(80).catch("").default(""),
  trip: z.string().trim().max(80).catch("").default(""),
  travelFrom: z.union([dateString, z.literal("")]).catch("").default(""),
  travelTo: z.union([dateString, z.literal("")]).catch("").default(""),
  createdFrom: z.union([dateString, z.literal("")]).catch("").default(""),
  createdTo: z.union([dateString, z.literal("")]).catch("").default(""),
  departure: z.string().trim().max(80).catch("").default(""),
  sort: z
    .enum(["created", "travel", "ref", "status"])
    .catch("created")
    .default("created"),
  dir: z.enum(["asc", "desc"]).catch("desc").default("desc"),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});

export type AdminBookingListParams = z.infer<typeof adminBookingListSchema>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseAdminBookingListParams(
  raw: Record<string, string | string[] | undefined>
): AdminBookingListParams {
  const candidate = {
    q: firstParam(raw.q),
    status: firstParam(raw.status),
    paymentStatus: firstParam(raw.paymentStatus),
    currency: firstParam(raw.currency),
    country: firstParam(raw.country),
    trip: firstParam(raw.trip),
    travelFrom: firstParam(raw.travelFrom),
    travelTo: firstParam(raw.travelTo),
    createdFrom: firstParam(raw.createdFrom),
    createdTo: firstParam(raw.createdTo),
    departure: firstParam(raw.departure),
    sort: firstParam(raw.sort),
    dir: firstParam(raw.dir),
    page: firstParam(raw.page),
  };
  const parsed = adminBookingListSchema.safeParse(candidate);
  return parsed.success
    ? parsed.data
    : {
        q: "",
        status: "",
        paymentStatus: "",
        currency: "",
        country: "",
        trip: "",
        travelFrom: "",
        travelTo: "",
        createdFrom: "",
        createdTo: "",
        departure: "",
        sort: "created",
        dir: "desc",
        page: 1,
      };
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

export function buildAdminBookingWhere(
  params: Pick<
    AdminBookingListParams,
    | "q"
    | "status"
    | "paymentStatus"
    | "currency"
    | "country"
    | "trip"
    | "travelFrom"
    | "travelTo"
    | "createdFrom"
    | "createdTo"
    | "departure"
  >
): Prisma.BookingWhereInput {
  const where: Prisma.BookingWhereInput = {};

  if (params.q) {
    where.OR = [
      { ref: { contains: params.q, mode: "insensitive" } },
      { contactName: { contains: params.q, mode: "insensitive" } },
      { contactEmail: { contains: params.q, mode: "insensitive" } },
      { contactPhone: { contains: params.q, mode: "insensitive" } },
    ];
  }
  if (params.status) {
    where.status = params.status as Prisma.BookingWhereInput["status"];
  }
  if (params.paymentStatus) {
    where.paymentStatus =
      params.paymentStatus as Prisma.BookingWhereInput["paymentStatus"];
  }
  if (params.currency) {
    where.currency = params.currency as Prisma.BookingWhereInput["currency"];
  }
  if (params.country) {
    where.trip = {
      ...(where.trip as Prisma.TripWhereInput | undefined),
      country: { slug: params.country },
    };
  }
  if (params.trip) {
    where.trip = {
      ...(where.trip as Prisma.TripWhereInput | undefined),
      id: params.trip,
    };
  }
  if (params.departure) {
    where.departureId = params.departure;
  }

  const travelFrom = dateStart(params.travelFrom);
  const travelTo = dateEndExclusive(params.travelTo);
  if (travelFrom || travelTo) {
    where.departure = {
      ...(where.departure as Prisma.DepartureWhereInput | undefined),
      startDate: {
        ...(travelFrom ? { gte: travelFrom } : {}),
        ...(travelTo ? { lt: travelTo } : {}),
      },
    };
  }

  const createdFrom = dateStart(params.createdFrom);
  const createdTo = dateEndExclusive(params.createdTo);
  if (createdFrom || createdTo) {
    where.createdAt = {
      ...(createdFrom ? { gte: createdFrom } : {}),
      ...(createdTo ? { lt: createdTo } : {}),
    };
  }

  return where;
}

const travellerInputSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter the traveller's full name.")
    .max(120, "Enter the traveller's full name."),
  age: z.coerce
    .number()
    .int("Enter a valid age.")
    .min(0, "Enter a valid age.")
    .max(120, "Enter a valid age."),
  passportNumber: z
    .string()
    .trim()
    .max(30, "Passport number is too long.")
    .optional()
    .or(z.literal("")),
  nationality: z
    .string()
    .trim()
    .max(60, "Nationality is too long.")
    .optional()
    .or(z.literal("")),
});

export const bookingStatusActionSchema = z
  .object({
    bookingId: z.string().uuid("Invalid booking id"),
    action: z.enum(["confirm", "complete", "cancel"]),
    reason: z.string().trim().max(500).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.action === "cancel" && (!value.reason || value.reason.length < 2)) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "Add a reason for cancelling this booking",
      });
    }
  });

export type BookingStatusActionInput = z.infer<typeof bookingStatusActionSchema>;

export const moveBookingDepartureSchema = z.object({
  bookingId: z.string().uuid("Invalid booking id"),
  departureId: z.string().uuid("Select a departure"),
  reprice: z.boolean().default(false),
});

export type MoveBookingDepartureInput = z.infer<
  typeof moveBookingDepartureSchema
>;

export const bookingNoteSchema = z.object({
  bookingId: z.string().uuid("Invalid booking id"),
  body: z
    .string()
    .trim()
    .min(2, "Add a note")
    .max(2000, "Note must be 2000 characters or fewer"),
});

export type BookingNoteInput = z.infer<typeof bookingNoteSchema>;

export const clientEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address");

export const createClientAccountSchema = z.object({
  email: clientEmailSchema,
  fullName: z
    .string()
    .trim()
    .min(2, "Enter the client's full name")
    .max(120, "Name is too long"),
  phone: z.string().trim().max(30, "Phone is too long").optional().default(""),
});

export type CreateClientAccountInput = z.infer<
  typeof createClientAccountSchema
>;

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

export const createAdminBookingSchema = z
  .object({
    clientId: z.string().uuid("Find or create a client account first"),
    tripId: z.string().uuid("Select a trip"),
    departureId: z.string().uuid("Select a departure"),
    adults: wholeNumber("Adults must be between 1 and 9", 1, MAX_ADULTS),
    children: wholeNumber("Children must be between 0 and 8", 0, MAX_CHILDREN),
    currency: z.enum(["INR", "JPY"], {
      message: "Select a currency",
    }),
    contactName: z
      .string()
      .trim()
      .min(2, "Enter the lead contact's full name")
      .max(100, "Contact name is too long"),
    contactPhone: z.string().trim().min(6, "Enter a contact phone").max(30),
    travellers: z
      .array(travellerInputSchema)
      .min(1, "Add details for every traveller")
      .max(MAX_TRAVELLERS, "You can book up to 9 travellers at once."),
    specialRequests: z
      .string()
      .trim()
      .max(MAX_SPECIAL_REQUESTS, "Special requests must be 500 characters or fewer")
      .optional()
      .default(""),
    markConfirmed: z.boolean().default(false),
    initialPayment: z
      .object({
        amount: wholeNumber("Enter a payment amount", 1, 500_000_000),
        method: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CARD", "OTHER"]),
        reference: z
          .string()
          .trim()
          .max(120, "Reference is too long")
          .optional()
          .default(""),
      })
      .nullable()
      .optional()
      .default(null),
  })
  .superRefine((value, ctx) => {
    if (value.adults + value.children > MAX_TRAVELLERS) {
      ctx.addIssue({
        code: "custom",
        path: ["travellers"],
        message: "You can book up to 9 travellers at once.",
      });
    }
    if (value.travellers.length !== value.adults + value.children) {
      ctx.addIssue({
        code: "custom",
        path: ["travellers"],
        message: "Add details for every traveller",
      });
      return;
    }
    const adultKinds = value.travellers.filter(
      (traveller) => travellerKindForAge(traveller.age) === "ADULT"
    ).length;
    const childKinds = value.travellers.length - adultKinds;
    if (adultKinds !== value.adults || childKinds !== value.children) {
      ctx.addIssue({
        code: "custom",
        path: ["travellers"],
        message: "Traveller ages must match the selected adults and children",
      });
    }
  });

export type CreateAdminBookingInput = z.infer<
  typeof createAdminBookingSchema
>;
