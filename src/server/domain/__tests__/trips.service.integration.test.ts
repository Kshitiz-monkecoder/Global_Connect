import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { TripEditorInput } from "@/lib/admin/trips";
import { messages } from "@/lib/messages";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("trips admin service (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let service: typeof import("@/server/services/trips");
  let queries: typeof import("@/server/queries/admin-trips");
  let actorId: string;
  let japanCountryId: string;
  const createdIds: string[] = [];

  function makeInput(overrides: Partial<TripEditorInput> = {}): TripEditorInput {
    const suffix = randomUUID().slice(0, 8);
    return {
      title: `M11 Test Trip ${suffix}`,
      slug: `m11-test-${suffix}`,
      countryId: japanCountryId,
      route: "Tokyo • Kyoto",
      summary: "A test trip created by the M11 integration suite.",
      about: "A detailed test description for the M11 integration suite.",
      badge: "Popular",
      featured: true,
      themes: ["Culture", "Family"],
      bestMonths: ["Mar", "Apr"],
      nights: 6,
      days: 7,
      prices: {
        INR: { adult: 100000, child: 75000, original: 120000 },
        JPY: { adult: 175000, child: 131000, original: 210000 },
      },
      heroImage: "/tours/mountain-lake.png",
      gallery: ["/tours/mountain-lake.png"],
      brochureUrl: null,
      offerEndsAt: null,
      highlights: [{ icon: "Star", label: "Bullet train ride" }],
      itinerary: [
        {
          day: 1,
          title: "Arrive in Tokyo",
          description: "Transfer to hotel",
          overnight: "Tokyo",
          image: "",
        },
      ],
      inclusions: ["Daily breakfast"],
      exclusions: ["Flights"],
      faqs: [{ question: "Is a visa needed?", answer: "Yes for Indian nationals." }],
      ...overrides,
    };
  }

  async function createTrip(overrides: Partial<TripEditorInput> = {}) {
    const result = await service.createTripForAdmin(actorId, makeInput(overrides));
    if (!result.ok) throw new Error(`create failed: ${result.error}`);
    createdIds.push(result.data.id);
    return result.data;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    service = await import("@/server/services/trips");
    queries = await import("@/server/queries/admin-trips");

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
    japanCountryId = country.id;
  });

  afterAll(async () => {
    if (prisma) {
      if (createdIds.length > 0) {
        await prisma.booking.deleteMany({ where: { tripId: { in: createdIds } } });
        await prisma.departure.deleteMany({ where: { tripId: { in: createdIds } } });
        await prisma.offer.updateMany({
          where: { tripId: { in: createdIds } },
          data: { tripId: null },
        });
        await prisma.trip.deleteMany({ where: { id: { in: createdIds } } });
        await prisma.auditLog.deleteMany({
          where: { entity: "trip", entityId: { in: createdIds } },
        });
      }
      await prisma.$disconnect();
    }
  });

  it("lists seeded trips with stats and loads a trip for editing", async () => {
    const stats = await queries.getAdminTripStats();
    expect(stats.total).toBeGreaterThanOrEqual(2);
    expect(stats.published).toBeGreaterThanOrEqual(1);

    const list = await queries.getAdminTrips({
      q: "",
      country: "japan",
      status: "",
      sort: "updated",
      dir: "desc",
      page: 1,
    });
    expect(list.rows.length).toBeGreaterThan(0);
    expect(list.rows.every((row) => row.countrySlug === "japan")).toBe(true);
    expect(list.rows[0].prices.INR).toBeDefined();
    expect(list.rows[0].prices.JPY).toBeDefined();

    const detail = await queries.getAdminTripById(list.rows[0].id);
    expect(detail).not.toBeNull();
    expect(detail?.updatedAt).toBeTruthy();
    expect(Array.isArray(detail?.itinerary)).toBe(true);
    expect(detail?.prices.INR.adult).toBeGreaterThan(0);
  });

  it("creates a draft trip with both prices, audit row and slug check", async () => {
    const created = await createTrip();
    expect(created.status).toBe("DRAFT");

    const row = await prisma.trip.findUniqueOrThrow({
      where: { id: created.id },
      select: {
        status: true,
        publishedAt: true,
        prices: { select: { currency: true, adult: true, child: true } },
      },
    });
    expect(row.status).toBe("DRAFT");
    expect(row.publishedAt).toBeNull();
    expect(row.prices).toHaveLength(2);
    expect(row.prices.find((p) => p.currency === "INR")?.adult).toBe(100000);

    const audit = await prisma.auditLog.findFirst({
      where: { entity: "trip", entityId: created.id, action: "trip.create" },
    });
    expect(audit?.actorId).toBe(actorId);

    const taken = await service.checkTripSlugForAdmin({ slug: created.slug });
    const available = await service.checkTripSlugForAdmin({
      slug: created.slug,
      excludeId: created.id,
    });
    expect(taken.ok && taken.data.available).toBe(false);
    expect(available.ok && available.data.available).toBe(true);
  });

  it("rejects a stale update and allows a fresh update including a slug change", async () => {
    const created = await createTrip();
    const stale = await service.updateTripForAdmin(actorId, {
      ...(makeInput({ slug: created.slug }) as unknown as Parameters<
        typeof service.updateTripForAdmin
      >[1]),
      id: created.id,
      updatedAt: "2000-01-01T00:00:00.000Z",
    });
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.error).toBe(messages.trips.stale());

    const fresh = await prisma.trip.findUniqueOrThrow({
      where: { id: created.id },
      select: { slug: true, updatedAt: true },
    });
    const newSlug = `${created.slug}-renamed`;
    const updated = await service.updateTripForAdmin(actorId, {
      ...makeInput({ slug: newSlug, title: "Updated M11 Trip" }),
      id: created.id,
      updatedAt: fresh.updatedAt.toISOString(),
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.data.slug).toBe(newSlug);
      expect(updated.data.previousSlug).toBe(created.slug);
    }

    expect(
      await prisma.trip.findUnique({ where: { slug: created.slug } })
    ).toBeNull();
    const row = await prisma.trip.findUniqueOrThrow({
      where: { id: created.id },
      select: { title: true, prices: { select: { adult: true, currency: true } } },
    });
    expect(row.title).toBe("Updated M11 Trip");
    expect(row.prices.find((p) => p.currency === "JPY")?.adult).toBe(175000);
  });

  it("enforces publish rules and lifecycle transitions", async () => {
    const incomplete = await createTrip({
      heroImage: "",
      itinerary: [],
      inclusions: [],
    });
    const blocked = await service.publishTripForAdmin(actorId, incomplete.id);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error).toContain("Hero image is added");

    const complete = await createTrip();
    const published = await service.publishTripForAdmin(actorId, complete.id);
    expect(published.ok).toBe(true);
    const publishedRow = await prisma.trip.findUniqueOrThrow({
      where: { id: complete.id },
      select: { status: true, publishedAt: true },
    });
    expect(publishedRow.status).toBe("PUBLISHED");
    expect(publishedRow.publishedAt).not.toBeNull();

    const unpublish = await service.unpublishTripForAdmin(actorId, complete.id);
    expect(unpublish.ok).toBe(true);
    expect(
      (await prisma.trip.findUniqueOrThrow({ where: { id: complete.id } })).status
    ).toBe("DRAFT");

    const archive = await service.archiveTripForAdmin(actorId, complete.id);
    expect(archive.ok).toBe(true);
    expect(
      (await prisma.trip.findUniqueOrThrow({ where: { id: complete.id } })).status
    ).toBe("ARCHIVED");

    const publishArchived = await service.publishTripForAdmin(actorId, complete.id);
    expect(publishArchived.ok).toBe(false);

    const restore = await service.unpublishTripForAdmin(actorId, complete.id);
    expect(restore.ok).toBe(true);
    expect(
      (await prisma.trip.findUniqueOrThrow({ where: { id: complete.id } })).status
    ).toBe("DRAFT");
  });

  it("duplicates a trip as a draft with -copy slug and no departures", async () => {
    const original = await createTrip();
    const duplicate = await service.duplicateTripForAdmin(actorId, original.id);
    expect(duplicate.ok).toBe(true);
    if (!duplicate.ok) return;
    createdIds.push(duplicate.data.id);

    expect(duplicate.data.slug).toBe(`${original.slug}-copy`);
    expect(duplicate.data.status).toBe("DRAFT");

    const copied = await prisma.trip.findUniqueOrThrow({
      where: { id: duplicate.data.id },
      select: {
        status: true,
        heroImage: true,
        prices: { select: { currency: true } },
        _count: { select: { departures: true, bookings: true } },
      },
    });
    expect(copied.status).toBe("DRAFT");
    expect(copied.heroImage).toBe("/tours/mountain-lake.png");
    expect(copied.prices).toHaveLength(2);
    expect(copied._count.departures).toBe(0);
    expect(copied._count.bookings).toBe(0);
  });

  it("bulk updates statuses and respects publish rules", async () => {
    const one = await createTrip();
    const two = await createTrip();
    const publish = await service.bulkSetStatusForAdmin(actorId, {
      ids: [one.id, two.id],
      status: "PUBLISHED",
    });
    expect(publish.ok && publish.data.updated).toBe(2);

    const drafts = await service.bulkSetStatusForAdmin(actorId, {
      ids: [one.id, two.id],
      status: "DRAFT",
    });
    expect(drafts.ok && drafts.data.updated).toBe(2);

    const archived = await service.bulkSetStatusForAdmin(actorId, {
      ids: [one.id, two.id],
      status: "ARCHIVED",
    });
    expect(archived.ok && archived.data.updated).toBe(2);

    const republish = await service.bulkSetStatusForAdmin(actorId, {
      ids: [one.id],
      status: "PUBLISHED",
    });
    expect(republish.ok).toBe(false);

    const statuses = await prisma.trip.findMany({
      where: { id: { in: [one.id, two.id] } },
      select: { status: true },
    });
    expect(statuses.every((trip) => trip.status === "ARCHIVED")).toBe(true);
  });

  it("blocks deleting a trip with bookings and deletes one without", async () => {
    const deletable = await createTrip();
    const deleted = await service.deleteTripForAdmin(actorId, deletable.id);
    expect(deleted.ok).toBe(true);
    expect(
      await prisma.trip.findUnique({ where: { id: deletable.id } })
    ).toBeNull();

    const booked = await createTrip();
    const departure = await prisma.departure.create({
      data: {
        tripId: booked.id,
        startDate: new Date(Date.UTC(2035, 0, 1)),
        seatsTotal: 10,
        seatsBooked: 1,
      },
      select: { id: true },
    });
    await prisma.booking.create({
      data: {
        ref: `GC-T${randomUUID().slice(0, 5).toUpperCase()}`,
        userId: actorId,
        tripId: booked.id,
        departureId: departure.id,
        adults: 1,
        children: 0,
        currency: "INR",
        pricePerAdult: 100000,
        pricePerChild: 0,
        totalAmount: 100000,
        status: "PENDING",
        paymentStatus: "UNPAID",
        contactName: "M11 Test",
        contactEmail: "m11@test.local",
        contactPhone: "+919999999999",
      },
    });

    const blocked = await service.deleteTripForAdmin(actorId, booked.id);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.error).toBe(messages.trips.deleteBlocked());
    }
    expect(
      await prisma.trip.findUnique({ where: { id: booked.id } })
    ).not.toBeNull();
  });
});
