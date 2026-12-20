import "server-only";
import { fail, ok, type ActionResult } from "@/lib/action";
import type {
  EnquiryUpdateInput,
  ReviewStatusInput,
  UserActiveInput,
  UserRoleInput,
} from "@/lib/admin/management";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/server/audit";

export interface UserMutationResult {
  userId: string;
  name: string;
  role: "user" | "admin";
  isActive: boolean;
}

export interface EnquiryMutationResult {
  id: string;
  ref: string | null;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED";
}

export interface ReviewMutationResult {
  id: string;
  status: "PENDING" | "APPROVED" | "HIDDEN";
  tripId: string;
  tripSlug: string;
  countrySlug: string;
  rating: number;
}

export async function setUserRoleForAdmin(
  actorId: string,
  input: UserRoleInput
): Promise<ActionResult<UserMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());
  if (input.userId === actorId) {
    return fail("You can't change your own role.");
  }

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const target = await tx.profile.findUnique({
        where: { id: input.userId },
        select: { id: true, email: true, fullName: true, role: true, isActive: true },
      });
      if (!target) return { error: "notFound" } as const;
      if (target.role === input.role) {
        return { error: "same" } as const;
      }
      if (target.role === "admin" && target.isActive && input.role === "user") {
        const activeAdmins = await tx.profile.count({
          where: { role: "admin", isActive: true },
        });
        if (activeAdmins <= 1) return { error: "lastAdmin" } as const;
      }
      await tx.profile.update({
        where: { id: target.id },
        data: { role: input.role },
      });
      await writeAudit(
        {
          actorId,
          action: "user.role",
          entity: "profile",
          entityId: target.id,
          meta: {
            email: target.email,
            name: target.fullName,
            from: target.role,
            to: input.role,
          },
        },
        tx
      );
      return {
        user: {
          userId: target.id,
          name: target.fullName ?? target.email ?? "User",
          role: input.role,
          isActive: target.isActive,
        },
      } as const;
    });

    if ("error" in result) {
      if (result.error === "notFound") return fail("User not found.");
      if (result.error === "same") return fail("That user already has this role.");
      return fail("You can't demote the last active admin.");
    }
    return ok(result.user);
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function setUserActiveForAdmin(
  actorId: string,
  input: UserActiveInput
): Promise<ActionResult<UserMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());
  if (input.userId === actorId) {
    return fail("You can't disable your own account.");
  }

  try {
    const target = await getPrisma().profile.findUnique({
      where: { id: input.userId },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
    if (!target) return fail("User not found.");

    if (!input.isActive && target.role === "admin" && target.isActive) {
      const activeAdmins = await getPrisma().profile.count({
        where: { role: "admin", isActive: true },
      });
      if (activeAdmins <= 1) {
        return fail("You can't disable the last active admin.");
      }
    }

    try {
      const admin = createAdminClient();
      const { error } = await admin.auth.admin.updateUserById(target.id, {
        ban_duration: input.isActive ? "none" : "876000h",
      });
      if (error) return fail("Couldn't update the auth account.");
    } catch {
      return fail("Couldn't update the auth account.");
    }

    await getPrisma().$transaction(async (tx) => {
      await tx.profile.update({
        where: { id: target.id },
        data: { isActive: input.isActive },
      });
      await writeAudit(
        {
          actorId,
          action: input.isActive ? "user.enable" : "user.disable",
          entity: "profile",
          entityId: target.id,
          meta: {
            email: target.email,
            name: target.fullName,
            from: target.isActive,
            to: input.isActive,
          },
        },
        tx
      );
    });

    return ok({
      userId: target.id,
      name: target.fullName ?? target.email ?? "User",
      role: target.role === "admin" ? "admin" : "user",
      isActive: input.isActive,
    });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function updateEnquiryForAdmin(
  actorId: string,
  input: EnquiryUpdateInput
): Promise<ActionResult<EnquiryMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const existing = await tx.enquiry.findUnique({
        where: { id: input.id },
        select: { id: true, ref: true, status: true, adminNotes: true },
      });
      if (!existing) return null;
      const data: { status?: "NEW" | "IN_PROGRESS" | "RESOLVED"; adminNotes?: string | null } = {};
      if (input.status !== undefined) data.status = input.status;
      if (input.adminNotes !== undefined) {
        data.adminNotes = input.adminNotes || null;
      }
      const updated = await tx.enquiry.update({
        where: { id: existing.id },
        data,
        select: { id: true, ref: true, status: true },
      });
      await writeAudit(
        {
          actorId,
          action: "enquiry.update",
          entity: "enquiry",
          entityId: existing.id,
          meta: {
            ref: existing.ref,
            fromStatus: existing.status,
            toStatus: updated.status,
            notesUpdated: input.adminNotes !== undefined,
          },
        },
        tx
      );
      return updated;
    });

    if (!result) return fail("Enquiry not found.");
    return ok({ id: result.id, ref: result.ref, status: result.status });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function setReviewStatusForAdmin(
  actorId: string,
  input: ReviewStatusInput
): Promise<ActionResult<ReviewMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());
  const targetStatus =
    input.action === "approve"
      ? "APPROVED"
      : input.action === "hide"
        ? "HIDDEN"
        : "PENDING";

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const review = await tx.review.findUnique({
        where: { id: input.id },
        select: {
          id: true,
          rating: true,
          status: true,
          tripId: true,
          trip: {
            select: { id: true, slug: true, country: { select: { slug: true } } },
          },
        },
      });
      if (!review) return null;
      await tx.review.update({
        where: { id: review.id },
        data: { status: targetStatus },
      });
      const aggregate = await tx.review.aggregate({
        where: { tripId: review.tripId, status: "APPROVED" },
        _avg: { rating: true },
        _count: { _all: true },
      });
      await tx.trip.update({
        where: { id: review.tripId },
        data: {
          ratingAvg: aggregate._avg.rating ?? 0,
          reviewCount: aggregate._count._all,
        },
      });
      await writeAudit(
        {
          actorId,
          action:
            input.action === "approve"
              ? "review.approve"
              : input.action === "hide"
                ? "review.hide"
                : "review.restore",
          entity: "review",
          entityId: review.id,
          meta: {
            tripId: review.tripId,
            rating: review.rating,
            from: review.status,
            to: targetStatus,
            ratingAvg: aggregate._avg.rating ?? 0,
            reviewCount: aggregate._count._all,
          },
        },
        tx
      );
      return {
        id: review.id,
        status: targetStatus,
        tripId: review.tripId,
        tripSlug: review.trip.slug,
        countrySlug: review.trip.country.slug,
        rating: review.rating,
      } as const;
    });

    if (!result) return fail("Review not found.");
    return ok(result);
  } catch {
    return fail(messages.common.genericFailure());
  }
}
