import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { messages } from "@/lib/messages";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

function dateOffset(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return date.toISOString().slice(0, 10);
}

describe.skipIf(!testUrl)("departures admin service (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let service: typeof import("@/server/services/departures");
  let queries: typeof import("@/server/queries/departures");
  let actorId: string;
  let tripId: string;
  let departureIds: string[] = [];

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    service = await import("@/server/services/departures");
    queries = await import("@/server/queries/departures");

    const admin = await prisma.profile.findFirst({
      where: { role: "admin" },
      select: { id: true },
    });
    if (!admin) throw new Error("Integration DB needs at least one admin profile");
    actorId = admin.id;

    const country = await prisma.country.findUniqueOrThrow({
      where: { slug: "japan" },
      select: { id: true },
    });

    const trip = await prisma.trip.create({
      data: {
        slug: `m12-test-${randomUUID().slice(0, 8)}`,
        countryId: country.id,
        title: "M12 Test Trip",
        route: "Tokyo",
        summary: "Departure integration test trip.",
        about: "Created by the M12 integration suite and removed afterwards.",
        heroImage: "/tours/mountain-lake.png",
        nights: 1,
        days: 2,
        status: "DRAFT",
      },
      select: { id: true },
    });
    tripId = trip.id;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.booking.deleteMany({ where: { tripId } });
      await prisma.departure.deleteMany({ where: { tripId } });
      await prisma.trip.deleteMany({ where: { id: tripId } });
      if (departureIds.length > 0) {
        await prisma.auditLog.deleteMany({
          where: { entity: "departure", entityId: { in: departureIds } },
        });
      }
      await prisma.$disconnect();
    }
  });

  it("creates a departure, rejects duplicates and past dates", async () => {
    const date = dateOffset(10);
    const created = await service.createDepartureForAdmin(actorId, {
      tripId,
      startDate: date,
      seatsTotal: 12,
      priceOverrides: { INR: 15000 },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    departureIds.push(created.data.id);

    const duplicate = await service.createDepartureForAdmin(actorId, {
      tripId,
      startDate: date,
      seatsTotal: 10,
      priceOverrides: null,
    });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect(duplicate.error).toBe(messages.departures.duplicate(date));

    const past = await service.createDepartureForAdmin(actorId, {
      tripId,
      startDate: dateOffset(-2),
      seatsTotal: 10,
      priceOverrides: null,
    });
    expect(past.ok).toBe(false);

    const rows = await queries.getAdminDeparturesForTrip(tripId);
    const row = rows.find((item) => item.id === created.data.id);
    expect(row?.seatsTotal).toBe(12);
    expect(row?.seatsLeft).toBe(12);
    expect(row?.priceOverrides).toEqual({ INR: 15000 });
  });

  it("bulk creates schedules, skips duplicates and never creates past dates", async () => {
    const start = dateOffset(20);
    const until = dateOffset(50);
    const first = await service.bulkCreateDeparturesForAdmin(actorId, {
      tripId,
      startDate: start,
      untilDate: until,
      repeat: "everyN",
      weekdays: [],
      intervalDays: 10,
      seatsTotal: 15,
      priceOverrides: null,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.created).toBe(4);
    expect(first.data.skipped).toBe(0);
    // Track all created departures for cleanup.
    const rows = await queries.getAdminDeparturesForTrip(tripId);
    departureIds = Array.from(new Set([...departureIds, ...rows.map((row) => row.id)]));

    const second = await service.bulkCreateDeparturesForAdmin(actorId, {
      tripId,
      startDate: start,
      untilDate: until,
      repeat: "everyN",
      weekdays: [],
      intervalDays: 10,
      seatsTotal: 15,
      priceOverrides: null,
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.data.created).toBe(0);
    expect(second.data.skipped).toBe(4);

    const past = await service.bulkCreateDeparturesForAdmin(actorId, {
      tripId,
      startDate: dateOffset(-5),
      untilDate: dateOffset(10),
      repeat: "everyN",
      weekdays: [],
      intervalDays: 5,
      seatsTotal: 15,
      priceOverrides: null,
    });
    expect(past.ok).toBe(false);
  });

  it("rejects reducing seats below booked and keeps booking snapshots on price change", async () => {
    const date = dateOffset(70);
    const created = await service.createDepartureForAdmin(actorId, {
      tripId,
      startDate: date,
      seatsTotal: 6,
      priceOverrides: null,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    departureIds.push(created.data.id);
    const departureId = created.data.id;

    await prisma.departure.update({
      where: { id: departureId },
      data: { seatsBooked: 2 },
    });
    await prisma.booking.create({
      data: {
        ref: `GC-D${randomUUID().slice(0, 5).toUpperCase()}`,
        userId: actorId,
        tripId,
        departureId,
        adults: 2,
        children: 0,
        currency: "INR",
        pricePerAdult: 10000,
        pricePerChild: 0,
        totalAmount: 20000,
        status: "CONFIRMED",
        paymentStatus: "UNPAID",
        contactName: "M12 Test",
        contactEmail: "m12@test.local",
        contactPhone: "+919999999999",
      },
    });

    const tooLow = await service.updateDepartureForAdmin(actorId, {
      id: departureId,
      seatsTotal: 1,
      priceOverrides: { INR: 15000 },
    });
    expect(tooLow.ok).toBe(false);
    if (!tooLow.ok) {
      expect(tooLow.error).toBe(messages.departures.belowBooked(2));
    }

    const updated = await service.updateDepartureForAdmin(actorId, {
      id: departureId,
      seatsTotal: 8,
      priceOverrides: { INR: 15000, JPY: 26000 },
    });
    expect(updated.ok).toBe(true);

    const departure = await prisma.departure.findUniqueOrThrow({
      where: { id: departureId },
      select: { seatsTotal: true, seatsBooked: true, priceOverrides: true },
    });
    expect(departure.seatsTotal).toBe(8);
    expect(departure.seatsBooked).toBe(2);
    expect(departure.priceOverrides).toEqual({ INR: 15000, JPY: 26000 });

    const booking = await prisma.booking.findFirstOrThrow({
      where: { departureId },
      select: { pricePerAdult: true, totalAmount: true, currency: true },
    });
    expect(booking.pricePerAdult).toBe(10000);
    expect(booking.totalAmount).toBe(20000);
    expect(booking.currency).toBe("INR");

    const deleteBlocked = await service.deleteDepartureForAdmin(actorId, departureId);
    expect(deleteBlocked.ok).toBe(false);
    if (!deleteBlocked.ok) {
      expect(deleteBlocked.error).toBe(messages.departures.hasBookings());
    }
  });

  it("closes sales, reopens and deletes an unused departure", async () => {
    const date = dateOffset(90);
    const created = await service.createDepartureForAdmin(actorId, {
      tripId,
      startDate: date,
      seatsTotal: 10,
      priceOverrides: null,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    departureIds.push(created.data.id);
    const departureId = created.data.id;

    const closed = await service.setDepartureStatusForAdmin(actorId, {
      id: departureId,
      status: "CLOSED",
    });
    expect(closed.ok).toBe(true);
    expect(
      (await prisma.departure.findUniqueOrThrow({ where: { id: departureId } }))
        .status
    ).toBe("CLOSED");

    const opened = await service.setDepartureStatusForAdmin(actorId, {
      id: departureId,
      status: "OPEN",
    });
    expect(opened.ok).toBe(true);
    expect(
      (await prisma.departure.findUniqueOrThrow({ where: { id: departureId } }))
        .status
    ).toBe("OPEN");

    const deleted = await service.deleteDepartureForAdmin(actorId, departureId);
    expect(deleted.ok).toBe(true);
    expect(
      await prisma.departure.findUnique({ where: { id: departureId } })
    ).toBeNull();
  });
});
