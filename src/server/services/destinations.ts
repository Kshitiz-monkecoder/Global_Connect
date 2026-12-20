import "server-only";
import { fail, ok, type ActionResult } from "@/lib/action";
import type {
  CountryActiveInput,
  CountryUpdateInput,
} from "@/lib/admin/destinations";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/server/audit";

export interface CountryMutationResult {
  slug: string;
  name: string;
  isActive: boolean;
  publishedTrips: number;
}

export async function updateCountryForAdmin(
  actorId: string,
  input: CountryUpdateInput
): Promise<ActionResult<CountryMutationResult>> {
  if (!isDatabaseConfigured()) {
    return fail(messages.common.genericFailure());
  }

  try {
    const prisma = getPrisma();
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.country.findUnique({
        where: { slug: input.slug },
        select: { id: true, name: true, isActive: true },
      });
      if (!existing) return null;

      const updated = await tx.country.update({
        where: { id: existing.id },
        data: {
          tagline: input.tagline,
          description: input.description,
          bestTime: input.bestTime,
          visaNote: input.visaNote,
          heroImage: input.heroImage,
          cardImage: input.cardImage,
          sortOrder: input.sortOrder,
          isActive: input.isActive,
        },
        select: { slug: true, name: true, isActive: true },
      });

      const publishedTrips = await tx.trip.count({
        where: { countryId: existing.id, status: "PUBLISHED" },
      });

      await writeAudit(
        {
          actorId,
          action: "country.update",
          entity: "country",
          entityId: existing.id,
          meta: {
            slug: updated.slug,
            name: updated.name,
            wasActive: existing.isActive,
            isActive: updated.isActive,
            sortOrder: input.sortOrder,
          },
        },
        tx
      );

      return { ...updated, publishedTrips };
    });

    if (!result) return fail(messages.destinations.notFound());
    return ok(result);
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function setCountryActiveForAdmin(
  actorId: string,
  input: CountryActiveInput
): Promise<ActionResult<CountryMutationResult>> {
  if (!isDatabaseConfigured()) {
    return fail(messages.common.genericFailure());
  }

  try {
    const prisma = getPrisma();
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.country.findUnique({
        where: { slug: input.slug },
        select: { id: true, name: true, isActive: true },
      });
      if (!existing) return null;

      const publishedTrips = await tx.trip.count({
        where: { countryId: existing.id, status: "PUBLISHED" },
      });

      if (existing.isActive === input.isActive) {
        return {
          slug: input.slug,
          name: existing.name,
          isActive: existing.isActive,
          publishedTrips,
        };
      }

      const updated = await tx.country.update({
        where: { id: existing.id },
        data: { isActive: input.isActive },
        select: { slug: true, name: true, isActive: true },
      });

      await writeAudit(
        {
          actorId,
          action: input.isActive ? "country.activate" : "country.deactivate",
          entity: "country",
          entityId: existing.id,
          meta: {
            slug: updated.slug,
            name: updated.name,
            wasActive: existing.isActive,
            isActive: updated.isActive,
          },
        },
        tx
      );

      return { ...updated, publishedTrips };
    });

    if (!result) return fail(messages.destinations.notFound());
    return ok(result);
  } catch {
    return fail(messages.common.genericFailure());
  }
}
