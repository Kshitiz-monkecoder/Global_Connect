"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_SPECIAL_REQUESTS,
  MAX_TRAVELLERS,
  travellerKindForAge,
} from "@/config/booking";
import { fail, type ActionResult } from "@/lib/action";
import { parseInput } from "@/lib/action";
import { messages } from "@/lib/messages";
import { assertUser } from "@/lib/auth/guards";
import { createBookingRequest } from "@/server/services/bookings";
import { notifyBookingByRef } from "@/server/services/email-outbox";
import { getLocale } from "@/lib/i18n/server";

const travellerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter the traveller's full name as on their passport.")
    .max(120, "Enter the traveller's full name as on their passport."),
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

const createBookingSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[a-z0-9-]+$/, "Invalid trip."),
    departureId: z.string().uuid("Select a departure."),
    adults: z.coerce
      .number()
      .int("Adults must be between 1 and 9.")
      .min(1, "Adults must be between 1 and 9.")
      .max(MAX_ADULTS, "Adults must be between 1 and 9."),
    children: z.coerce
      .number()
      .int("Children must be between 0 and 8.")
      .min(0, "Children must be between 0 and 8.")
      .max(MAX_CHILDREN, "Children must be between 0 and 8."),
    currency: z.enum(["INR", "JPY"]),
    contactName: z
      .string()
      .trim()
      .min(2, "Enter the lead contact's full name.")
      .max(100, "Enter the lead contact's full name."),
    contactPhone: z.string().trim().min(6).max(30),
    travellers: z
      .array(travellerSchema)
      .min(1, messages.booking.travellersRequired())
      .max(MAX_TRAVELLERS, "You can book up to 9 travellers at once."),
    specialRequests: z
      .string()
      .trim()
      .max(MAX_SPECIAL_REQUESTS, messages.booking.specialRequestsLong())
      .optional()
      .or(z.literal("")),
    agree: z.boolean(),
    idempotencyKey: z.string().trim().min(8).max(120),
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
        message: messages.booking.travellersRequired(),
      });
    }
    if (!value.agree) {
      ctx.addIssue({
        code: "custom",
        path: ["agree"],
        message: messages.booking.termsRequired(),
      });
    }

    const adultKinds = value.travellers.filter(
      (traveller) => travellerKindForAge(traveller.age) === "ADULT"
    ).length;
    const childKinds = value.travellers.length - adultKinds;
    if (adultKinds !== value.adults || childKinds !== value.children) {
      ctx.addIssue({
        code: "custom",
        path: ["travellers"],
        message: messages.booking.travellersMismatch(),
      });
    }
  });

export type CreateBookingInput = z.input<typeof createBookingSchema>;

export async function createBooking(
  rawInput: unknown
): Promise<ActionResult<{ ref: string; slug: string }>> {
  const guard = await assertUser();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(createBookingSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const email = guard.data.email ?? guard.data.profile?.email ?? "";
  if (!email) {
    return fail(messages.common.authRequired());
  }

  const result = await createBookingRequest({
    userId: guard.data.id,
    userEmail: email,
    slug: parsed.data.slug,
    departureId: parsed.data.departureId,
    adults: parsed.data.adults,
    children: parsed.data.children,
    currency: parsed.data.currency,
    contactName: parsed.data.contactName,
    contactPhone: parsed.data.contactPhone,
    travellers: parsed.data.travellers,
    specialRequests: parsed.data.specialRequests || null,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  if (!result.ok) return result;

  revalidatePath(`/tours/${result.data.slug}`);
  revalidatePath("/account/bookings");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  revalidateCatalog();

  const ref = result.data.ref;
  const locale = await getLocale();
  after(async () => {
    await notifyBookingByRef(ref, "booking_received", locale);
  });

  return result;
}
