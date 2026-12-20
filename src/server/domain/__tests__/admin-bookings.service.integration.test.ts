import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { CreateAdminBookingInput } from "@/lib/admin/bookings";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("admin bookings service (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let service: typeof import("@/server/services/admin-bookings");
  let queries: typeof import("@/server/queries/admin-bookings");
  let clientBookings: typeof import("@/server/queries/bookings");
  let actorId: string;
  let tripId: string;
  let tripPrices: Array<{ currency: "INR" | "JPY"; adult: number; child: number }>;
  const departureIds: string[] = [];
  const bookingIds: string[] = [];

  async function createDeparture(date: string, seatsTotal: number) {
    const departure = await prisma.departure.create({
      data: {
        tripId,
        startDate: new Date(`${date}T00:00:00.000Z`),
        seatsTotal,
        seatsBooked: 0,
        status: "OPEN",
      },
      select: { id: true },
    });
    departureIds.push(departure.id);
    return departure.id;
  }

  function makeInput(
    departureId: string,
    overrides: Partial<CreateAdminBookingInput> = {}
  ): CreateAdminBookingInput {
    return {
      clientId: actorId,
      tripId,
      departureId,
      adults: 2,
      children: 1,
      currency: "INR",
      contactName: "M13 Test Contact",
      contactPhone: "+91 98765 43210",
      travellers: [
        { fullName: "Adult One", age: 34, passportNumber: "", nationality: "India" },
        { fullName: "Adult Two", age: 32, passportNumber: "", nationality: "India" },
        { fullName: "Child One", age: 8, passportNumber: "", nationality: "India" },
      ],
      specialRequests: "",
      markConfirmed: false,
      initialPayment: null,
      ...overrides,
    };
  }

  async function createBooking(
    departureId: string,
    overrides: Partial<CreateAdminBookingInput> = {}
  ) {
    const result = await service.createAdminBookingForAdmin(
      actorId,
      makeInput(departureId, overrides)
    );
    if (!result.ok) throw new Error(`create failed: ${result.error}`);
    bookingIds.push(result.data.id);
    return result.data;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    service = await import("@/server/services/admin-bookings");
    queries = await import("@/server/queries/admin-bookings");
    clientBookings = await import("@/server/queries/bookings");

    const admin = await prisma.profile.findFirst({
      where: { role: "admin", isActive: true },
      select: { id: true },
    });
    if (!admin) throw new Error("Integration DB needs an admin profile");
    actorId = admin.id;

    const trip = await prisma.trip.findUniqueOrThrow({
      where: { slug: "kerala-backwaters-bliss" },
      select: {
        id: true,
        prices: { select: { currency: true, adult: true, child: true } },
      },
    });
    tripId = trip.id;
    tripPrices = trip.prices;
  });

  afterAll(async () => {
    if (prisma) {
      const payments = bookingIds.length
        ? await prisma.payment.findMany({
            where: { bookingId: { in: bookingIds } },
            select: { id: true },
          })
        : [];
      if (bookingIds.length > 0) {
        await prisma.auditLog.deleteMany({
          where: { entity: "booking", entityId: { in: bookingIds } },
        });
        await prisma.auditLog.deleteMany({
          where: {
            entity: "payment",
            entityId: { in: payments.map((payment) => payment.id) },
          },
        });
        await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
      }
      if (departureIds.length > 0) {
        await prisma.departure.deleteMany({
          where: { id: { in: departureIds } },
        });
      }
      await prisma.$disconnect();
    }
  });

  it("creates phone bookings with server pricing, seats and optional confirmation/payment", async () => {
    const departureId = await createDeparture("2036-01-15", 10);
    const created = await createBooking(departureId);
    const pending = await prisma.booking.findUniqueOrThrow({
      where: { id: created.id },
      select: {
        status: true,
        paymentStatus: true,
        totalAmount: true,
        pricePerAdult: true,
        pricePerChild: true,
        currency: true,
        departure: { select: { seatsBooked: true } },
        _count: { select: { travellers: true, payments: true } },
      },
    });
    expect(pending.status).toBe("PENDING");
    expect(pending.paymentStatus).toBe("UNPAID");
    expect(pending.currency).toBe("INR");
    expect(pending.departure.seatsBooked).toBe(3);
    expect(pending._count.travellers).toBe(3);
    expect(pending._count.payments).toBe(0);
    const inr = tripPrices.find((price) => price.currency === "INR")!;
    expect(pending.pricePerAdult).toBe(inr.adult);
    expect(pending.pricePerChild).toBe(inr.child);
    expect(pending.totalAmount).toBe(inr.adult * 2 + inr.child);

    const confirmed = await createBooking(departureId, {
      adults: 1,
      children: 0,
      travellers: [
        { fullName: "Solo Adult", age: 30, passportNumber: "", nationality: "India" },
      ],
      markConfirmed: true,
      initialPayment: { amount: 10000, method: "CASH", reference: "TEST-REF" },
    });
    const withPayment = await prisma.booking.findUniqueOrThrow({
      where: { id: confirmed.id },
      select: {
        status: true,
        paymentStatus: true,
        departure: { select: { seatsBooked: true } },
        payments: {
          select: { amount: true, method: true, currency: true, recordedById: true },
        },
      },
    });
    expect(withPayment.status).toBe("CONFIRMED");
    expect(withPayment.paymentStatus).toBe("PARTIAL");
    expect(withPayment.departure.seatsBooked).toBe(4);
    expect(withPayment.payments).toHaveLength(1);
    expect(withPayment.payments[0]).toMatchObject({
      amount: 10000,
      method: "CASH",
      currency: "INR",
      recordedById: actorId,
    });

    const audit = await prisma.auditLog.findFirst({
      where: { entity: "booking", entityId: created.id, action: "booking.create" },
    });
    expect(audit).not.toBeNull();
  });

  it("enforces legal status transitions and releases seats on cancellation", async () => {
    const departureId = await createDeparture("2036-02-15", 10);
    const booking = await createBooking(departureId);

    const confirm = await service.updateBookingStatusForAdmin(actorId, {
      bookingId: booking.id,
      action: "confirm",
    });
    expect(confirm.ok && confirm.data.status).toBe("CONFIRMED");

    const completeEarly = await service.updateBookingStatusForAdmin(actorId, {
      bookingId: booking.id,
      action: "complete",
    });
    expect(completeEarly.ok).toBe(false);

    const cancel = await service.updateBookingStatusForAdmin(actorId, {
      bookingId: booking.id,
      action: "cancel",
      reason: "Customer asked to cancel",
    });
    expect(cancel.ok && cancel.data.status).toBe("CANCELLED");
    expect(
      (await prisma.departure.findUniqueOrThrow({ where: { id: departureId } }))
        .seatsBooked
    ).toBe(0);

    const cancelAgain = await service.updateBookingStatusForAdmin(actorId, {
      bookingId: booking.id,
      action: "cancel",
      reason: "Again",
    });
    expect(cancelAgain.ok).toBe(false);
    if (!cancelAgain.ok) {
      expect(cancelAgain.error).toContain("Not allowed");
    }

    const confirmCancelled = await service.updateBookingStatusForAdmin(actorId, {
      bookingId: booking.id,
      action: "confirm",
    });
    expect(confirmCancelled.ok).toBe(false);

    const paid = await createBooking(departureId, {
      markConfirmed: true,
      initialPayment: { amount: 5000, method: "UPI", reference: "UPI-1" },
    });
    const cancelPaid = await service.updateBookingStatusForAdmin(actorId, {
      bookingId: paid.id,
      action: "cancel",
      reason: "Paid booking cancelled",
    });
    expect(cancelPaid.ok && cancelPaid.data.hadPayments).toBe(true);

    const completedDeparture = await createDeparture("2036-03-15", 10);
    const toComplete = await createBooking(completedDeparture, {
      markConfirmed: true,
    });
    const statusAfterConfirm = await service.updateBookingStatusForAdmin(
      actorId,
      { bookingId: toComplete.id, action: "confirm" }
    );
    expect(statusAfterConfirm.ok).toBe(false); // already confirmed
    await prisma.departure.update({
      where: { id: completedDeparture },
      data: { startDate: new Date("2020-01-01T00:00:00.000Z") },
    });
    const completed = await service.updateBookingStatusForAdmin(actorId, {
      bookingId: toComplete.id,
      action: "complete",
    });
    expect(completed.ok && completed.data.status).toBe("COMPLETED");
  });

  it("moves bookings between departures, swaps seats and re-prices only when asked", async () => {
    const depA = await createDeparture("2036-04-15", 6);
    const depB = await createDeparture("2036-05-15", 6);
    const depSmall = await createDeparture("2036-06-15", 1);

    const booking = await createBooking(depA, {
      adults: 2,
      children: 0,
      travellers: [
        { fullName: "Adult One", age: 34 },
        { fullName: "Adult Two", age: 30 },
      ],
    });
    const snapshot = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      select: { pricePerAdult: true, totalAmount: true, currency: true },
    });

    await prisma.departure.update({
      where: { id: depB },
      data: { priceOverrides: { INR: 50000 } },
    });

    const moved = await service.moveBookingDepartureForAdmin(actorId, {
      bookingId: booking.id,
      departureId: depB,
      reprice: false,
    });
    expect(moved.ok).toBe(true);
    let after = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      select: {
        departureId: true,
        pricePerAdult: true,
        totalAmount: true,
        departure: { select: { seatsBooked: true } },
      },
    });
    expect(after.departureId).toBe(depB);
    expect(after.pricePerAdult).toBe(snapshot.pricePerAdult);
    expect(after.totalAmount).toBe(snapshot.totalAmount);
    expect(after.departure.seatsBooked).toBe(2);
    expect(
      (await prisma.departure.findUniqueOrThrow({ where: { id: depA } }))
        .seatsBooked
    ).toBe(0);

    const tooSmall = await service.moveBookingDepartureForAdmin(actorId, {
      bookingId: booking.id,
      departureId: depSmall,
      reprice: false,
    });
    expect(tooSmall.ok).toBe(false);

    const repriced = await service.moveBookingDepartureForAdmin(actorId, {
      bookingId: booking.id,
      departureId: depA,
      reprice: true,
    });
    expect(repriced.ok).toBe(true);
    after = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      select: {
        departureId: true,
        pricePerAdult: true,
        totalAmount: true,
        departure: { select: { seatsBooked: true } },
      },
    });
    expect(after.departureId).toBe(depA);
    expect(after.pricePerAdult).toBe(snapshot.pricePerAdult);
    expect(after.departure.seatsBooked).toBe(2);
    expect(
      (await prisma.departure.findUniqueOrThrow({ where: { id: depB } }))
        .seatsBooked
    ).toBe(0);

    const audit = await prisma.auditLog.findFirst({
      where: {
        entity: "booking",
        entityId: booking.id,
        action: "booking.move_departure",
      },
    });
    expect(audit).not.toBeNull();
  });

  it("lists/filters bookings, shows detail notes/activity and client-confirmed status", async () => {
    const departureId = await createDeparture("2036-07-15", 8);
    const booking = await createBooking(departureId, { markConfirmed: true });

    const firstNote = await service.addBookingNoteForAdmin(actorId, {
      bookingId: booking.id,
      body: "First internal note",
    });
    const secondNote = await service.addBookingNoteForAdmin(actorId, {
      bookingId: booking.id,
      body: "Second internal note",
    });
    expect(firstNote.ok && secondNote.ok).toBe(true);

    const detail = await queries.getAdminBookingDetail(booking.id);
    expect(detail).not.toBeNull();
    expect(detail?.bookingRef).toBe(booking.ref);
    expect(detail?.notes[0].body).toBe("Second internal note");
    expect(detail?.notes).toHaveLength(2);
    expect(detail?.activity.some((item) => item.action === "booking.note")).toBe(true);
    expect(detail?.activity.some((item) => item.action === "booking.create")).toBe(true);

    const clientView = await clientBookings.getBookingByRefForViewer(booking.ref, {
      id: actorId,
      role: "admin",
    });
    expect(clientView?.status).toBe("CONFIRMED");

    const list = await queries.getAdminBookings({
      q: booking.ref,
      status: "CONFIRMED",
      paymentStatus: "",
      currency: "INR",
      country: "india",
      trip: tripId,
      travelFrom: "2036-07-01",
      travelTo: "2036-07-31",
      createdFrom: "",
      createdTo: "",
      departure: departureId,
      sort: "created",
      dir: "desc",
      page: 1,
    });
    expect(list.rows.some((row) => row.id === booking.id)).toBe(true);

    const noMatch = await queries.getAdminBookings({
      q: booking.ref,
      status: "",
      paymentStatus: "",
      currency: "JPY",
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
    });
    expect(noMatch.rows.some((row) => row.id === booking.id)).toBe(false);

    const stats = await queries.getAdminBookingStats();
    expect(stats.total).toBeGreaterThanOrEqual(1);
    expect(stats.confirmed).toBeGreaterThanOrEqual(1);
    expect(stats.confirmedValue.INR).toBeGreaterThanOrEqual(0);
    expect(stats.confirmedValue.JPY).toBeGreaterThanOrEqual(0);

    const found = await service.findClientByEmailForAdmin(
      (await prisma.profile.findUniqueOrThrow({ where: { id: actorId } })).email!
    );
    expect(found.ok && found.data.found).toBe(true);
    const missing = await service.findClientByEmailForAdmin(
      `missing-${randomUUID()}@test.local`
    );
    expect(missing.ok && missing.data.found).toBe(false);
  });
});
