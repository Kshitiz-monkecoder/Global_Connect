import "server-only";
import { Prisma } from "@prisma/client";
import { fail, ok, type ActionResult } from "@/lib/action";
import type {
  BulkSetStatusInput,
  TripEditorInput,
  TripUpdateInput,
} from "@/lib/admin/trips";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import {
  evaluatePublishRules,
  failedBlockerLabels,
} from "@/lib/trips/publishRules";
import { writeAudit } from "@/server/audit";
import type { TripStatusValue } from "@/types/admin-trips";

type Tx = Prisma.TransactionClient;

export interface TripSaveResult {
  id: string;
  slug: string;
  updatedAt: string;
  status: TripStatusValue;
  countrySlug: string;
}

export interface TripUpdateResult extends TripSaveResult {
  previousSlug: string;
}

export interface TripStatusResult {
  id: string;
  slug: string;
  countrySlug: string;
  updatedAt: string;
}

export interface TripBulkResult {
  updated: number;
  slugs: string[];
  countrySlugs: string[];
}

function isUniqueSlugError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function serializeTripFields(input: TripEditorInput) {
  return {
    title: input.title,
    slug: input.slug,
    countryId: input.countryId,
    route: input.route,
    summary: input.summary,
    about: input.about,
    badge: input.badge || null,
    featured: input.featured,
    themes: input.themes,
    bestMonths: input.bestMonths,
    nights: input.nights,
    days: input.days,
    heroImage: input.heroImage,
    gallery: input.gallery,
    brochureUrl: input.brochureUrl,
    offerEndsAt: input.offerEndsAt ? new Date(input.offerEndsAt) : null,
    highlights: input.highlights as unknown as Prisma.InputJsonValue,
    itinerary: input.itinerary.map((day) => ({
      day: day.day,
      title: day.title,
      description: day.description,
      ...(day.overnight ? { overnight: day.overnight } : {}),
      ...(day.image ? { image: day.image } : {}),
    })) as unknown as Prisma.InputJsonValue,
    inclusions: input.inclusions,
    exclusions: input.exclusions,
    faqs: input.faqs as unknown as Prisma.InputJsonValue,
  };
}

async function upsertPrices(
  tx: Tx,
  tripId: string,
  prices: TripEditorInput["prices"]
): Promise<void> {
  for (const currency of ["INR", "JPY"] as const) {
    const block = prices[currency];
    await tx.tripPrice.upsert({
      where: { tripId_currency: { tripId, currency } },
      create: {
        tripId,
        currency,
        adult: block.adult,
        child: block.child,
        original: block.original,
      },
      update: {
        adult: block.adult,
        child: block.child,
        original: block.original,
      },
    });
  }
}

async function isSlugTaken(
  tx: Tx,
  slug: string,
  excludeId?: string
): Promise<boolean> {
  const existing = await tx.trip.findFirst({
    where: {
      slug,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return Boolean(existing);
}

export async function createTripForAdmin(
  actorId: string,
  input: TripEditorInput
): Promise<ActionResult<TripSaveResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const country = await tx.country.findUnique({
        where: { id: input.countryId },
        select: { slug: true },
      });
      if (!country) return { error: "badCountry" } as const;
      if (await isSlugTaken(tx, input.slug)) {
        return { error: "slugTaken" } as const;
      }

      const created = await tx.trip.create({
        data: { ...serializeTripFields(input), status: "DRAFT" },
        select: { id: true, slug: true, status: true, updatedAt: true },
      });
      await upsertPrices(tx, created.id, input.prices);

      await writeAudit(
        {
          actorId,
          action: "trip.create",
          entity: "trip",
          entityId: created.id,
          meta: { slug: created.slug, title: input.title },
        },
        tx
      );

      return {
        created,
        countrySlug: country.slug,
      } as const;
    });

    if ("error" in result) {
      if (result.error === "badCountry") {
        return fail("Select a valid country", {
          countryId: "Select a valid country",
        });
      }
      return fail(messages.trips.slugTaken(), {
        slug: messages.trips.slugTaken(),
      });
    }

    return ok({
      id: result.created.id,
      slug: result.created.slug,
      updatedAt: result.created.updatedAt.toISOString(),
      status: "DRAFT",
      countrySlug: result.countrySlug,
    });
  } catch (error) {
    if (isUniqueSlugError(error)) {
      return fail(messages.trips.slugTaken(), {
        slug: messages.trips.slugTaken(),
      });
    }
    return fail(messages.common.genericFailure());
  }
}

export async function updateTripForAdmin(
  actorId: string,
  input: TripUpdateInput
): Promise<ActionResult<TripUpdateResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const existing = await tx.trip.findUnique({
        where: { id: input.id },
        select: { id: true, slug: true, updatedAt: true },
      });
      if (!existing) return { error: "notFound" } as const;
      if (existing.updatedAt.toISOString() !== input.updatedAt) {
        return { error: "stale" } as const;
      }

      const country = await tx.country.findUnique({
        where: { id: input.countryId },
        select: { slug: true },
      });
      if (!country) return { error: "badCountry" } as const;
      if (await isSlugTaken(tx, input.slug, input.id)) {
        return { error: "slugTaken" } as const;
      }

      const updated = await tx.trip.update({
        where: { id: input.id },
        data: serializeTripFields(input),
        select: { id: true, slug: true, status: true, updatedAt: true },
      });
      await upsertPrices(tx, updated.id, input.prices);

      await writeAudit(
        {
          actorId,
          action: "trip.update",
          entity: "trip",
          entityId: updated.id,
          meta: {
            slug: updated.slug,
            previousSlug: existing.slug,
            title: input.title,
            changedSlug: existing.slug !== updated.slug,
          },
        },
        tx
      );

      return {
        updated,
        previousSlug: existing.slug,
        countrySlug: country.slug,
      } as const;
    });

    if ("error" in result) {
      if (result.error === "notFound") {
        return fail(messages.trips.notFound());
      }
      if (result.error === "stale") {
        return fail(messages.trips.stale());
      }
      if (result.error === "badCountry") {
        return fail("Select a valid country", {
          countryId: "Select a valid country",
        });
      }
      return fail(messages.trips.slugTaken(), {
        slug: messages.trips.slugTaken(),
      });
    }

    return ok({
      id: result.updated.id,
      slug: result.updated.slug,
      previousSlug: result.previousSlug,
      updatedAt: result.updated.updatedAt.toISOString(),
      status: result.updated.status as TripStatusValue,
      countrySlug: result.countrySlug,
    });
  } catch (error) {
    if (isUniqueSlugError(error)) {
      return fail(messages.trips.slugTaken(), {
        slug: messages.trips.slugTaken(),
      });
    }
    return fail(messages.common.genericFailure());
  }
}

const publishSelect = {
  id: true,
  slug: true,
  title: true,
  countryId: true,
  summary: true,
  about: true,
  heroImage: true,
  nights: true,
  itinerary: true,
  inclusions: true,
  status: true,
  publishedAt: true,
  updatedAt: true,
  country: { select: { slug: true } },
  prices: { select: { currency: true, adult: true } },
  departures: {
    where: { status: "OPEN" },
    select: { id: true },
  },
} as const;

type PublishTripRow = Prisma.TripGetPayload<{ select: typeof publishSelect }>;

function publishEvaluation(trip: PublishTripRow) {
  return evaluatePublishRules({
    title: trip.title,
    slug: trip.slug,
    countryId: trip.countryId,
    summary: trip.summary,
    about: trip.about,
    heroImage: trip.heroImage,
    nights: trip.nights,
    itinerary: trip.itinerary,
    inclusions: trip.inclusions,
    prices: trip.prices,
    openDepartures: trip.departures.length,
  });
}

export async function publishTripForAdmin(
  actorId: string,
  id: string
): Promise<ActionResult<TripStatusResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({
        where: { id },
        select: publishSelect,
      });
      if (!trip) return { error: "notFound" } as const;
      if (trip.status === "ARCHIVED") {
        return { error: "archived" } as const;
      }
      if (trip.status === "PUBLISHED") {
        return {
          trip: {
            id: trip.id,
            slug: trip.slug,
            countrySlug: trip.country.slug,
            updatedAt: trip.updatedAt.toISOString(),
          },
        } as const;
      }

      const evaluation = publishEvaluation(trip);
      const failed = failedBlockerLabels(evaluation);
      if (failed.length > 0) return { error: "blocked", failed } as const;

      const updated = await tx.trip.update({
        where: { id },
        data: {
          status: "PUBLISHED",
          publishedAt: trip.publishedAt ?? new Date(),
        },
        select: { updatedAt: true },
      });
      await writeAudit(
        {
          actorId,
          action: "trip.publish",
          entity: "trip",
          entityId: id,
          meta: { slug: trip.slug, title: trip.title },
        },
        tx
      );

      return {
        trip: {
          id: trip.id,
          slug: trip.slug,
          countrySlug: trip.country.slug,
          updatedAt: updated.updatedAt.toISOString(),
        },
      } as const;
    });

    if ("error" in result && result.error === "notFound") {
      return fail(messages.trips.notFound());
    }
    if ("error" in result && result.error === "archived") {
      return fail(messages.trips.archivedPublish());
    }
    if ("error" in result && result.error === "blocked") {
      return fail(messages.trips.publishBlocked(result.failed.join(", ")));
    }
    if ("trip" in result) return ok(result.trip);
    return fail(messages.common.genericFailure());
  } catch {
    return fail(messages.common.genericFailure());
  }
}

async function changeStatus(
  actorId: string,
  id: string,
  nextStatus: "DRAFT" | "ARCHIVED",
  action: string
): Promise<ActionResult<TripStatusResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({
        where: { id },
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          updatedAt: true,
          country: { select: { slug: true } },
        },
      });
      if (!trip) return { error: "notFound" } as const;
      if (trip.status === nextStatus) {
        return {
          trip: {
            id: trip.id,
            slug: trip.slug,
            countrySlug: trip.country.slug,
            updatedAt: trip.updatedAt.toISOString(),
          },
        } as const;
      }

      const updated = await tx.trip.update({
        where: { id },
        data: { status: nextStatus },
        select: { updatedAt: true },
      });
      await writeAudit(
        {
          actorId,
          action,
          entity: "trip",
          entityId: id,
          meta: {
            slug: trip.slug,
            title: trip.title,
            from: trip.status,
            to: nextStatus,
          },
        },
        tx
      );

      return {
        trip: {
          id: trip.id,
          slug: trip.slug,
          countrySlug: trip.country.slug,
          updatedAt: updated.updatedAt.toISOString(),
        },
      } as const;
    });

    if ("error" in result) return fail(messages.trips.notFound());
    return ok(result.trip);
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function unpublishTripForAdmin(
  actorId: string,
  id: string
): Promise<ActionResult<TripStatusResult>> {
  return changeStatus(actorId, id, "DRAFT", "trip.unpublish");
}

export async function archiveTripForAdmin(
  actorId: string,
  id: string
): Promise<ActionResult<TripStatusResult>> {
  return changeStatus(actorId, id, "ARCHIVED", "trip.archive");
}

export async function duplicateTripForAdmin(
  actorId: string,
  id: string
): Promise<ActionResult<TripSaveResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const original = await tx.trip.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          slug: true,
          countryId: true,
          route: true,
          summary: true,
          about: true,
          badge: true,
          featured: true,
          themes: true,
          bestMonths: true,
          nights: true,
          days: true,
          heroImage: true,
          gallery: true,
          brochureUrl: true,
          offerEndsAt: true,
          highlights: true,
          itinerary: true,
          inclusions: true,
          exclusions: true,
          faqs: true,
          country: { select: { slug: true } },
          prices: {
            select: { currency: true, adult: true, child: true, original: true },
          },
        },
      });
      if (!original) return { error: "notFound" } as const;

      const baseSlug = `${original.slug}-copy`;
      let newSlug = baseSlug;
      let suffix = 2;
      while (await isSlugTaken(tx, newSlug)) {
        newSlug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }

      const created = await tx.trip.create({
        data: {
          title: original.title,
          slug: newSlug,
          countryId: original.countryId,
          route: original.route,
          summary: original.summary,
          about: original.about,
          badge: original.badge,
          featured: original.featured,
          themes: original.themes,
          bestMonths: original.bestMonths,
          nights: original.nights,
          days: original.days,
          heroImage: original.heroImage,
          gallery: original.gallery,
          brochureUrl: original.brochureUrl,
          offerEndsAt: original.offerEndsAt,
          highlights: original.highlights as Prisma.InputJsonValue,
          itinerary: original.itinerary as Prisma.InputJsonValue,
          inclusions: original.inclusions,
          exclusions: original.exclusions,
          faqs: original.faqs as Prisma.InputJsonValue,
          status: "DRAFT",
        },
        select: { id: true, slug: true, status: true, updatedAt: true },
      });

      if (original.prices.length > 0) {
        await tx.tripPrice.createMany({
          data: original.prices.map((price) => ({
            tripId: created.id,
            currency: price.currency,
            adult: price.adult,
            child: price.child,
            original: price.original,
          })),
        });
      }

      await writeAudit(
        {
          actorId,
          action: "trip.duplicate",
          entity: "trip",
          entityId: created.id,
          meta: {
            fromId: original.id,
            fromSlug: original.slug,
            slug: created.slug,
            title: original.title,
          },
        },
        tx
      );

      return {
        created,
        countrySlug: original.country.slug,
      } as const;
    });

    if ("error" in result) return fail(messages.trips.notFound());
    return ok({
      id: result.created.id,
      slug: result.created.slug,
      updatedAt: result.created.updatedAt.toISOString(),
      status: "DRAFT",
      countrySlug: result.countrySlug,
    });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export interface TripDeleteResult {
  id: string;
  slug: string;
  title: string;
  countrySlug: string;
}

export async function deleteTripForAdmin(
  actorId: string,
  id: string
): Promise<ActionResult<TripDeleteResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({
        where: { id },
        select: {
          id: true,
          slug: true,
          title: true,
          country: { select: { slug: true } },
        },
      });
      if (!trip) return { error: "notFound" } as const;

      const bookings = await tx.booking.count({ where: { tripId: id } });
      if (bookings > 0) return { error: "blocked" } as const;

      await tx.trip.delete({ where: { id } });
      await writeAudit(
        {
          actorId,
          action: "trip.delete",
          entity: "trip",
          entityId: id,
          meta: { slug: trip.slug, title: trip.title },
        },
        tx
      );

      return {
        trip: {
          id: trip.id,
          slug: trip.slug,
          title: trip.title,
          countrySlug: trip.country.slug,
        },
      } as const;
    });

    if ("error" in result) {
      if (result.error === "blocked") {
        return fail(messages.trips.deleteBlocked());
      }
      return fail(messages.trips.notFound());
    }
    return ok(result.trip);
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function bulkSetStatusForAdmin(
  actorId: string,
  input: BulkSetStatusInput
): Promise<ActionResult<TripBulkResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  type BulkTxResult =
    | { error: "archived" }
    | { error: "blocked"; failed: string[] }
    | { updated: number; slugs: string[]; countrySlugs: string[] };

  try {
    const result = await getPrisma().$transaction<BulkTxResult>(async (tx) => {
      const trips = await tx.trip.findMany({
        where: { id: { in: input.ids } },
        select: publishSelect,
      });
      if (trips.length === 0) {
        return { updated: 0, slugs: [], countrySlugs: [] };
      }

      if (input.status === "PUBLISHED") {
        const archived = trips.filter((trip) => trip.status === "ARCHIVED");
        if (archived.length > 0) {
          return { error: "archived" };
        }
        const failed: string[] = [];
        for (const trip of trips) {
          if (trip.status === "PUBLISHED") continue;
          const labels = failedBlockerLabels(publishEvaluation(trip));
          if (labels.length > 0) {
            failed.push(`${trip.title}: ${labels.join(", ")}`);
          }
        }
        if (failed.length > 0) return { error: "blocked", failed };
      }

      const slugs: string[] = [];
      const countrySlugs: string[] = [];
      let updated = 0;

      for (const trip of trips) {
        if (trip.status === input.status) continue;
        await tx.trip.update({
          where: { id: trip.id },
          data: {
            status: input.status,
            ...(input.status === "PUBLISHED"
              ? { publishedAt: trip.publishedAt ?? new Date() }
              : {}),
          },
        });
        await writeAudit(
          {
            actorId,
            action:
              input.status === "PUBLISHED"
                ? "trip.publish"
                : input.status === "ARCHIVED"
                  ? "trip.archive"
                  : "trip.unpublish",
            entity: "trip",
            entityId: trip.id,
            meta: {
              slug: trip.slug,
              title: trip.title,
              from: trip.status,
              to: input.status,
              bulk: true,
            },
          },
          tx
        );
        updated += 1;
        slugs.push(trip.slug);
        countrySlugs.push(trip.country.slug);
      }

      return { updated, slugs, countrySlugs };
    });

    if ("error" in result) {
      if (result.error === "archived") {
        return fail(messages.trips.archivedPublish());
      }
      return fail(messages.trips.publishBlocked(result.failed.join(" | ")));
    }
    return ok(result);
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function checkTripSlugForAdmin(input: {
  slug: string;
  excludeId?: string;
}): Promise<ActionResult<{ available: boolean }>> {
  if (!isDatabaseConfigured()) return ok({ available: true });

  try {
    const existing = await getPrisma().trip.findFirst({
      where: {
        slug: input.slug,
        ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
      },
      select: { id: true },
    });
    return ok({ available: !existing });
  } catch {
    return fail(messages.common.genericFailure());
  }
}
