import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("payments admin service (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let service: typeof import("@/server/services/payments");
  let queries: typeof import("@/server/queries/admin-payments");
  let clientBookings: typeof import("@/server/queries/bookings");
  let actorId: string;
  let tripId: string;
  const departureIds: string[] = [];
  const bookingIds: string[] = [];

  async function createBooking(
    currency: "INR" | "JPY",
    totalAmount: number,
    pricePerAdult: number,
    adults: number
  ) {
    const departure = await prisma.departure.create({
      data: {
        tripId,
        startDate: new Date(
          Date.UTC(2036, 8 + departureIds.length, 1)
        ),
        seatsTotal: 20,
        seatsBooked: adults,
        status: "OPEN",
      },
      select: { id: true },
    });
    departureIds.push(departure.id);

    const booking = await prisma.booking.create({
      data: {
        ref: `GC-${randomUUID().slice(0, 6).toUpperCase()}`,
        userId: actorId,
        tripId,
        departureId: departure.id,
        adults,
        children: 0,
        currency,
        pricePerAdult,
        pricePerChild: 0,
        totalAmount,
        status: "CONFIRMED",
        paymentStatus: "UNPAID",
        contactName: "M14 Test Customer",
        contactEmail: "m14@test.local",
        contactPhone: "+91 98765 43210",
      },
      select: { id: true, ref: true },
    });
    bookingIds.push(booking.id);
    return booking;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    service = await import("@/server/services/payments");
    queries = await import("@/server/queries/admin-payments");
    clientBookings = await import("@/server/queries/bookings");

    const admin = await prisma.profile.findFirst({
      where: { role: "admin", isActive: true },
      select: { id: true },
    });
    if (!admin) throw new Error("Integration DB needs an admin profile");
    actorId = admin.id;

    const trip = await prisma.trip.findUniqueOrThrow({
      where: { slug: "kerala-backwaters-bliss" },
      select: { id: true },
    });
    tripId = trip.id;
  });

  afterAll(async () => {
    if (prisma) {
      const payments = bookingIds.length
        ? await prisma.payment.findMany({
            where: { bookingId: { in: bookingIds } },
            select: { id: true },
          })
        : [];
      if (payments.length > 0) {
        await prisma.auditLog.deleteMany({
          where: {
            entity: "payment",
            entityId: { in: payments.map((payment) => payment.id) },
          },
        });
      }
      if (bookingIds.length > 0) {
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

  it("records INR partial/full payments and a full refund with derived statuses", async () => {
    const booking = await createBooking("INR", 30000, 10000, 3);

    const p1 = await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      currency: "INR",
      amount: 10000,
      method: "CASH",
      reference: "RCPT-1",
      note: "",
      paidAt: "",
    });
    expect(p1.ok && p1.data.paymentStatus).toBe("PARTIAL");
    expect(p1.ok && p1.data.balanceDue).toBe(20000);
    expect(
      (await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } }))
        .paymentStatus
    ).toBe("PARTIAL");

    const p2 = await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      amount: 20000,
      method: "UPI",
      reference: "UPI-2",
      note: "",
      paidAt: "",
    });
    expect(p2.ok && p2.data.paymentStatus).toBe("PAID");
    expect(p2.ok && p2.data.balanceDue).toBe(0);

    const refund = await service.recordRefundForAdmin(actorId, {
      bookingId: booking.id,
      amount: 30000,
      reason: "Customer cancellation",
      method: "BANK_TRANSFER",
      reference: "RF-1",
    });
    expect(refund.ok && refund.data.paymentStatus).toBe("REFUNDED");
    expect(
      (await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } }))
        .paymentStatus
    ).toBe("REFUNDED");

    const tooMuch = await service.recordRefundForAdmin(actorId, {
      bookingId: booking.id,
      amount: 100,
      reason: "Customer cancellation",
      method: "BANK_TRANSFER",
      reference: "",
    });
    expect(tooMuch.ok).toBe(false);

    const audit = await prisma.auditLog.findMany({
      where: { entity: "payment", action: "payment.refund" },
    });
    expect(audit.length).toBeGreaterThanOrEqual(1);

    const clientView = await clientBookings.getBookingByRefForViewer(
      booking.ref,
      { id: actorId, role: "admin" }
    );
    expect(clientView?.payments).toHaveLength(3);
    expect(clientView?.paymentStatus).toBe("REFUNDED");

    const lookup = await service.lookupPaymentBookingForAdmin(booking.ref);
    expect(lookup.ok && lookup.data.balanceDue).toBe(30000);

    const receipt = await queries.getAdminPaymentReceipt(p1.ok ? p1.data.id : "");
    expect(receipt?.payment.amount).toBe(10000);
    expect(receipt?.booking.ref).toBe(booking.ref);
  });

  it("handles a JPY booking, rejects currency mismatch, future dates and excess refunds", async () => {
    const booking = await createBooking("JPY", 150000, 150000, 1);

    const mismatch = await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      currency: "INR",
      amount: 50000,
      method: "CASH",
      reference: "",
      note: "",
      paidAt: "",
    });
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) {
      expect(mismatch.fieldErrors?.currency).toBeDefined();
    }

    const future = await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      amount: 50000,
      method: "BANK_TRANSFER",
      reference: "",
      note: "",
      paidAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    expect(future.ok).toBe(false);

    const p1 = await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      currency: "JPY",
      amount: 50000,
      method: "BANK_TRANSFER",
      reference: "JP-1",
      note: "",
      paidAt: "",
    });
    expect(p1.ok && p1.data.paymentStatus).toBe("PARTIAL");

    const overRefund = await service.recordRefundForAdmin(actorId, {
      bookingId: booking.id,
      amount: 60000,
      reason: "Customer cancellation",
    });
    expect(overRefund.ok).toBe(false);

    const p2 = await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      currency: "JPY",
      amount: 100000,
      method: "BANK_TRANSFER",
      reference: "JP-2",
      note: "",
      paidAt: "",
    });
    expect(p2.ok && p2.data.paymentStatus).toBe("PAID");

    const refund = await service.recordRefundForAdmin(actorId, {
      bookingId: booking.id,
      amount: 150000,
      reason: "Customer cancellation",
    });
    expect(refund.ok && refund.data.paymentStatus).toBe("REFUNDED");
  });

  it("serialises concurrent payment writes without a wrong payment status", async () => {
    const booking = await createBooking("INR", 30000, 30000, 1);
    const [a, b] = await Promise.all([
      service.recordPaymentForAdmin(actorId, {
        bookingId: booking.id,
        amount: 15000,
        method: "CASH",
        reference: "C1",
        note: "",
        paidAt: "",
      }),
      service.recordPaymentForAdmin(actorId, {
        bookingId: booking.id,
        amount: 15000,
        method: "UPI",
        reference: "C2",
        note: "",
        paidAt: "",
      }),
    ]);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);

    const row = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      select: {
        paymentStatus: true,
        payments: { select: { amount: true, kind: true } },
      },
    });
    expect(row.paymentStatus).toBe("PAID");
    expect(row.payments).toHaveLength(2);
    const net = row.payments.reduce(
      (sum, payment) =>
        payment.kind === "PAYMENT" ? sum + payment.amount : sum - payment.amount,
      0
    );
    expect(net).toBe(30000);
  });

  it("lists/filters payments and returns per-currency stats", async () => {
    const booking = await createBooking("INR", 30000, 30000, 1);
    const payment = await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      amount: 10000,
      method: "CASH",
      reference: `LIST-${randomUUID().slice(0, 6)}`,
      note: "",
      paidAt: new Date().toISOString(),
    });
    expect(payment.ok).toBe(true);
    const reference = `LIST-${randomUUID().slice(0, 6)}`;
    await service.recordPaymentForAdmin(actorId, {
      bookingId: booking.id,
      amount: 5000,
      method: "UPI",
      reference,
      note: "",
      paidAt: new Date().toISOString(),
    });

    const list = await queries.getAdminPaymentsList({
      q: reference,
      method: "UPI",
      kind: "PAYMENT",
      dateFrom: "",
      dateTo: "",
      page: 1,
    });
    expect(list.rows.some((row) => row.reference === reference)).toBe(true);

    const noMatch = await queries.getAdminPaymentsList({
      q: reference,
      method: "CARD",
      kind: "PAYMENT",
      dateFrom: "",
      dateTo: "",
      page: 1,
    });
    expect(noMatch.rows).toHaveLength(0);

    const stats = await queries.getAdminPaymentStats();
    expect(stats.INR.unpaidConfirmed).toBeGreaterThanOrEqual(0);
    expect(stats.JPY.unpaidConfirmed).toBeGreaterThanOrEqual(0);
    expect(stats.INR.outstandingConfirmed).toBeGreaterThanOrEqual(0);
  });
});
