import "server-only";
import { Prisma } from "@prisma/client";
import { fail, ok, type ActionResult } from "@/lib/action";
import {
  formatDateOnly,
  generateDepartureDates,
  parseDateOnly,
  todayDateOnly,
  type DepartureBulkCreateInput,
  type DepartureCreateInput,
  type DepartureStatusInput,
  type DepartureUpdateInput,
  type PriceOverridesInput,
} from "@/lib/admin/departures";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/server/audit";

type Tx = Prisma.TransactionClient;

export interface DepartureMutationResult {
  id: string;
  tripId: string;
  slug: string;
  countrySlug: string;
}

export interface DepartureBulkResult {
  created: number;
  skipped: number;
  dates: string[];
  tripId: string;
  slug: string;
  countrySlug: string;
}

function overridesForWrite(overrides: PriceOverridesInput) {
  return overrides
    ? (overrides as Prisma.InputJsonValue)
    : Prisma.DbNull;
}

async function getTripContext(
  tx: Tx,
  tripId: string
): Promise<{ id: string; slug: string; countrySlug: string } | null> {
  const trip = await tx.trip.findUnique({
    where: { id: tripId },
    select: { id: true, slug: true, country: { select: { slug: true } } },
  });
  if (!trip) return null;
  return { id: trip.id, slug: trip.slug, countrySlug: trip.country.slug };
}

function isDuplicateError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function createDepartureForAdmin(
  actorId: string,
  input: DepartureCreateInput
): Promise<ActionResult<DepartureMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const today = todayDateOnly();
  if (input.startDate < today) {
    return fail(messages.departures.pastDate(), {
      startDate: messages.departures.pastDate(),
    });
  }
  const startDate = parseDateOnly(input.startDate);
  if (!startDate) {
    return fail("Enter a valid date", { startDate: "Enter a valid date" });
  }

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const trip = await getTripContext(tx, input.tripId);
      if (!trip) return { error: "tripNotFound" } as const;

      const existing = await tx.departure.findUnique({
        where: {
          tripId_startDate: { tripId: input.tripId, startDate },
        },
        select: { id: true },
      });
      if (existing) return { error: "duplicate" } as const;

      const departure = await tx.departure.create({
        data: {
          tripId: input.tripId,
          startDate,
          seatsTotal: input.seatsTotal,
          priceOverrides: overridesForWrite(input.priceOverrides),
        },
        select: { id: true },
      });

      await writeAudit(
        {
          actorId,
          action: "departure.create",
          entity: "departure",
          entityId: departure.id,
          meta: {
            tripId: trip.id,
            slug: trip.slug,
            startDate: input.startDate,
            seatsTotal: input.seatsTotal,
            priceOverrides: input.priceOverrides,
          },
        },
        tx
      );

      return { departure, trip } as const;
    });

    if ("error" in result) {
      if (result.error === "tripNotFound") return fail(messages.departures.tripNotFound());
      return fail(messages.departures.duplicate(input.startDate), {
        startDate: messages.departures.duplicate(input.startDate),
      });
    }

    return ok({
      id: result.departure.id,
      tripId: result.trip.id,
      slug: result.trip.slug,
      countrySlug: result.trip.countrySlug,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return fail(messages.departures.duplicate(input.startDate), {
        startDate: messages.departures.duplicate(input.startDate),
      });
    }
    return fail(messages.common.genericFailure());
  }
}

export async function bulkCreateDeparturesForAdmin(
  actorId: string,
  input: DepartureBulkCreateInput
): Promise<ActionResult<DepartureBulkResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  const today = todayDateOnly();
  if (input.startDate < today) {
    return fail(messages.departures.pastDate(), {
      startDate: messages.departures.pastDate(),
    });
  }

  const dates = generateDepartureDates(
    {
      startDate: input.startDate,
      untilDate: input.untilDate,
      repeat: input.repeat,
      weekdays: input.weekdays,
      intervalDays: input.intervalDays,
    },
    today
  );

  if (dates.length === 0) {
    return fail(messages.departures.noDates(), {
      untilDate: messages.departures.noDates(),
    });
  }

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const trip = await getTripContext(tx, input.tripId);
      if (!trip) return { error: "tripNotFound" } as const;

      const parsedDates = dates
        .map((date) => parseDateOnly(date))
        .filter((date): date is Date => date !== null);

      const existing = await tx.departure.findMany({
        where: {
          tripId: input.tripId,
          startDate: { in: parsedDates },
        },
        select: { startDate: true },
      });
      const existingSet = new Set(
        existing.map((row) => formatDateOnly(row.startDate))
      );

      const toCreate = dates.filter((date) => !existingSet.has(date));
      const createdDates: string[] = [];

      for (const date of toCreate) {
        const parsed = parseDateOnly(date);
        if (!parsed) continue;
        const departure = await tx.departure.create({
          data: {
            tripId: input.tripId,
            startDate: parsed,
            seatsTotal: input.seatsTotal,
            priceOverrides: overridesForWrite(input.priceOverrides),
          },
          select: { id: true },
        });
        await writeAudit(
          {
            actorId,
            action: "departure.create",
            entity: "departure",
            entityId: departure.id,
            meta: {
              tripId: trip.id,
              slug: trip.slug,
              startDate: date,
              seatsTotal: input.seatsTotal,
              priceOverrides: input.priceOverrides,
              bulk: true,
            },
          },
          tx
        );
        createdDates.push(date);
      }

      return {
        created: createdDates.length,
        skipped: dates.length - createdDates.length,
        dates: createdDates,
        trip,
      } as const;
    });

    if ("error" in result) return fail(messages.departures.tripNotFound());

    return ok({
      created: result.created,
      skipped: result.skipped,
      dates: result.dates,
      tripId: result.trip.id,
      slug: result.trip.slug,
      countrySlug: result.trip.countrySlug,
    });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function updateDepartureForAdmin(
  actorId: string,
  input: DepartureUpdateInput
): Promise<ActionResult<DepartureMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const existing = await tx.departure.findUnique({
        where: { id: input.id },
        select: {
          id: true,
          tripId: true,
          seatsTotal: true,
          seatsBooked: true,
          priceOverrides: true,
          trip: { select: { id: true, slug: true, country: { select: { slug: true } } } },
        },
      });
      if (!existing) return { error: "notFound" } as const;

      if (input.seatsTotal < existing.seatsBooked) {
        return { error: "belowBooked", booked: existing.seatsBooked } as const;
      }

      await tx.departure.update({
        where: { id: existing.id },
        data: {
          seatsTotal: input.seatsTotal,
          priceOverrides: overridesForWrite(input.priceOverrides),
        },
      });

      await writeAudit(
        {
          actorId,
          action: "departure.update",
          entity: "departure",
          entityId: existing.id,
          meta: {
            tripId: existing.trip.id,
            slug: existing.trip.slug,
            departureId: existing.id,
            seatsTotal: input.seatsTotal,
            previousSeatsTotal: existing.seatsTotal,
            priceOverrides: input.priceOverrides,
            previousPriceOverrides: existing.priceOverrides,
          },
        },
        tx
      );

      return {
        trip: {
          id: existing.trip.id,
          slug: existing.trip.slug,
          countrySlug: existing.trip.country.slug,
        },
      } as const;
    });

    if ("error" in result) {
      if (result.error === "belowBooked") {
        const message = messages.departures.belowBooked(result.booked);
        return fail(message, { seatsTotal: message });
      }
      return fail(messages.departures.departureNotFound());
    }

    return ok({
      id: input.id,
      tripId: result.trip.id,
      slug: result.trip.slug,
      countrySlug: result.trip.countrySlug,
    });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function setDepartureStatusForAdmin(
  actorId: string,
  input: DepartureStatusInput
): Promise<ActionResult<DepartureMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const existing = await tx.departure.findUnique({
        where: { id: input.id },
        select: {
          id: true,
          status: true,
          seatsTotal: true,
          trip: { select: { id: true, slug: true, title: true, country: { select: { slug: true } } } },
        },
      });
      if (!existing) return { error: "notFound" } as const;

      const trip = {
        id: existing.trip.id,
        slug: existing.trip.slug,
        countrySlug: existing.trip.country.slug,
      };

      if (existing.status !== input.status) {
        await tx.departure.update({
          where: { id: existing.id },
          data: { status: input.status },
        });
        await writeAudit(
          {
            actorId,
            action: input.status === "OPEN" ? "departure.open" : "departure.close",
            entity: "departure",
            entityId: existing.id,
            meta: {
              tripId: trip.id,
              slug: trip.slug,
              title: existing.trip.title,
              from: existing.status,
              to: input.status,
            },
          },
          tx
        );
      }

      return { trip } as const;
    });

    if ("error" in result) return fail(messages.departures.departureNotFound());

    return ok({
      id: input.id,
      tripId: result.trip.id,
      slug: result.trip.slug,
      countrySlug: result.trip.countrySlug,
    });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function deleteDepartureForAdmin(
  actorId: string,
  id: string
): Promise<ActionResult<DepartureMutationResult>> {
  if (!isDatabaseConfigured()) return fail(messages.common.genericFailure());

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const existing = await tx.departure.findUnique({
        where: { id },
        select: {
          id: true,
          tripId: true,
          startDate: true,
          seatsTotal: true,
          seatsBooked: true,
          trip: { select: { id: true, slug: true, country: { select: { slug: true } } } },
          _count: { select: { bookings: true } },
        },
      });
      if (!existing) return { error: "notFound" } as const;
      if (existing.seatsBooked > 0 || existing._count.bookings > 0) {
        return { error: "hasBookings" } as const;
      }

      await tx.departure.delete({ where: { id: existing.id } });
      await writeAudit(
        {
          actorId,
          action: "departure.delete",
          entity: "departure",
          entityId: existing.id,
          meta: {
            tripId: existing.trip.id,
            slug: existing.trip.slug,
            startDate: formatDateOnly(existing.startDate),
            seatsTotal: existing.seatsTotal,
          },
        },
        tx
      );

      return {
        trip: {
          id: existing.trip.id,
          slug: existing.trip.slug,
          countrySlug: existing.trip.country.slug,
        },
      } as const;
    });

    if ("error" in result) {
      if (result.error === "hasBookings") {
        return fail(messages.departures.hasBookings());
      }
      return fail(messages.departures.departureNotFound());
    }

    return ok({
      id,
      tripId: result.trip.id,
      slug: result.trip.slug,
      countrySlug: result.trip.countrySlug,
    });
  } catch {
    return fail(messages.common.genericFailure());
  }
}
