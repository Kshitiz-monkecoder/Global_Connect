"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import {
  enquiryUpdateSchema,
  reviewStatusSchema,
  userActiveSchema,
  userRoleSchema,
} from "@/lib/admin/management";
import {
  setReviewStatusForAdmin,
  setUserActiveForAdmin,
  setUserRoleForAdmin,
  updateEnquiryForAdmin,
  type EnquiryMutationResult,
  type ReviewMutationResult,
  type UserMutationResult,
} from "@/server/services/admin-m15";
import { notifyReviewApprovedById } from "@/server/services/email-outbox";

export async function setUserRole(
  rawInput: unknown
): Promise<ActionResult<UserMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(userRoleSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const result = await setUserRoleForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return result;
}

export async function setUserActive(
  rawInput: unknown
): Promise<ActionResult<UserMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(userActiveSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const result = await setUserActiveForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return result;
}

export async function updateEnquiry(
  rawInput: unknown
): Promise<ActionResult<EnquiryMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(enquiryUpdateSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const result = await updateEnquiryForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;
  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");
  return result;
}

export async function setReviewStatus(
  rawInput: unknown
): Promise<ActionResult<ReviewMutationResult>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(reviewStatusSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const result = await setReviewStatusForAdmin(guard.data.id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/admin");
  revalidatePath("/admin/reviews");
  revalidatePath("/");
  revalidatePath("/tours");
  revalidatePath(`/tours/${result.data.tripSlug}`);
  revalidatePath("/tours/[slug]", "page");
  revalidatePath("/destinations");
  revalidatePath(`/destinations/${result.data.countrySlug}`);
  revalidatePath("/destinations/[country]", "page");
  revalidateCatalog();
  if (result.data.status === "APPROVED") {
    const reviewId = result.data.id;
    after(async () => {
      await notifyReviewApprovedById(reviewId);
    });
  }
  return result;
}
