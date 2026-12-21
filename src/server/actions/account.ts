"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { DISPLAY_CURRENCY_COOKIE } from "@/config/currency";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  cancelBookingSchema,
  profileUpdateSchema,
  reviewSchema,
} from "@/lib/account/schemas";
import { assertUser } from "@/lib/auth/guards";
import {
  cancelBookingForUser,
  submitReviewForUser,
  toggleWishlistForUser,
  updateProfileForUser,
} from "@/server/services/account";
import { notifyBookingByRef } from "@/server/services/email-outbox";
import { getLocale } from "@/lib/i18n/server";

export async function updateProfile(
  rawInput: unknown
): Promise<
  ActionResult<{
    fullName: string;
    phone: string | null;
    preferredCurrency: "INR" | "JPY";
  }>
> {
  const guard = await assertUser();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(profileUpdateSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await updateProfileForUser(
    guard.data.id,
    guard.data.email ?? guard.data.profile?.email ?? "",
    {
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      preferredCurrency: parsed.data.preferredCurrency,
    }
  );

  if (!result.ok) return result;

  const cookieStore = await cookies();
  cookieStore.set(DISPLAY_CURRENCY_COOKIE, result.data.preferredCurrency, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/account");
  revalidatePath("/", "layout");
  return result;
}

export async function toggleWishlist(
  tripId: string
): Promise<ActionResult<{ saved: boolean }>> {
  const guard = await assertUser();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(z.string().uuid(), tripId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await toggleWishlistForUser(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/account/wishlist");
  revalidatePath("/", "layout");
  return result;
}

export async function cancelBooking(
  rawInput: unknown
): Promise<ActionResult<{ ref: string; slug: string; hadPayments: boolean }>> {
  const guard = await assertUser();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(cancelBookingSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await cancelBookingForUser(guard.data.id, guard.data.role, {
    ref: parsed.data.ref,
    reason: parsed.data.reason,
    otherReason: parsed.data.otherReason || undefined,
  });

  if (!result.ok) return result;

  revalidatePath(`/bookings/${result.data.ref}`);
  revalidatePath("/bookings/[ref]", "page");
  revalidatePath("/account/bookings");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  revalidatePath(`/tours/${result.data.slug}`);
  revalidateCatalog();
  const bookingRef = result.data.ref;
  const locale = await getLocale();
  after(async () => {
    await notifyBookingByRef(bookingRef, "booking_cancelled", locale);
  });
  return result;
}

export async function submitReview(
  rawInput: unknown
): Promise<ActionResult<{ reviewId: string; status: "PENDING"; slug: string }>> {
  const guard = await assertUser();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(reviewSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const result = await submitReviewForUser(guard.data.id, {
    ref: parsed.data.ref,
    rating: parsed.data.rating,
    title: parsed.data.title,
    body: parsed.data.body,
  });

  if (!result.ok) return result;

  revalidatePath(`/bookings/${parsed.data.ref}`);
  revalidatePath(`/tours/${result.data.slug}`);
  revalidatePath("/admin/reviews");
  return result;
}
