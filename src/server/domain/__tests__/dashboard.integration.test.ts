import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addDateOnly, kolkataToday } from "@/lib/admin/dashboard";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("dashboard queries (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let getDashboardData: typeof import("@/server/queries/dashboard").getDashboardData;
  let actorId: string;
  let tripId: string;
  let countryId: string;
  const departureIds: string[] = [];
  const bookingIds: string[] = [];
  const enquiryIds: string[] = [];
  const auditIds: string[] = [];
  const tempTripIds: string[] = [];

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    getDashboardData = (await import("@/server/queries/dashboard"))
      .getDashboardData;

    const admin = await prisma.profile.findFirst({
      where: { role: "admin", isActive: true },
      select: { id: true },
    });
    if (!admin) throw new Error("Integration DB needs an admin profile");
    actorId = admin.id;
    const trip = await prisma.trip.findUniqueOrThrow({
      where: { slug: "kerala-backwaters-bliss" },
      select: { id: true, countryId: true },
    });
    tripId = trip.id;
    countryId = trip.countryId;
  });

  afterAll(async () => {
    if (!prisma) return;
    if (auditIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { id: { in: auditIds } } });
    }
    if (bookingIds.length > 0) {
      await prisma.payment.deleteMany({
        where: { bookingId: { in: bookingIds } },
      });
      await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
    }
    if (departureIds.length > 0) {
      await prisma.departure.deleteMany({
        where: { id: { in: departureIds } },
      });
    }
    if (enquiryIds.length > 0) {
      await prisma.enquiry.deleteMany({ where: { id: { in: enquiryIds } } });
    }
    if (tempTripIds.length > 0) {
      await prisma.trip.deleteMany({ where: { id: { in: tempTripIds } } });
    }
    await prisma.$disconnect();
  });

  it("returns zeroed, NaN-free data on an empty range", async () => {
    const data = await getDashboardData({
      range: "custom",
      from: "2020-01-01",
      to: "2020-01-31",
      currency: "INR",
    });
    expect(data.cards).toHaveLength(6);
    for (const card of data.cards) {
      expect(card.value).not.toContain("NaN");
      expect(card.value).toBe(card.key === "bookings" || card.key === "pending" || card.key === "enquiries" ? "0" : "₹0");
    }
    expect(data.trend.bookings.every((value) => value === 0)).toBe(true);
    expect(data.statusSlices.reduce((sum, slice) => sum + slice.value, 0)).toBe(0);
    expect(data.recentBookings).toEqual([]);
  });

  it("reflects new bookings, payments, enquiries, attention items and currency filtering", async () => {
    const today = kolkataToday();
    const future = addDateOnly(today, 5);
    const departure = await prisma.departure.create({
      data: {
        tripId,
        startDate: new Date(`${future}T00:00:00.000Z`),
        seatsTotal: 3,
        seatsBooked: 1,
        status: "OPEN",
      },
      select: { id: true },
    });
    departureIds.push(departure.id);

    const confirmed = await prisma.booking.create({
      data: {
        ref: `GC-D${randomUUID().slice(0, 5).toUpperCase()}`,
        userId: actorId,
        tripId,
        departureId: departure.id,
        adults: 2,
        children: 0,
        currency: "INR",
        pricePerAdult: 15000,
        pricePerChild: 0,
        totalAmount: 30000,
        status: "CONFIRMED",
        paymentStatus: "PARTIAL",
        contactName: "Dashboard Confirmed",
        contactEmail: "dash-confirmed@test.local",
        contactPhone: "+919876543210",
      },
      select: { id: true, ref: true },
    });
    bookingIds.push(confirmed.id);
    await prisma.payment.create({
      data: {
        bookingId: confirmed.id,
        currency: "INR",
        amount: 10000,
        kind: "PAYMENT",
        method: "CASH",
        recordedById: actorId,
      },
    });

    const pending = await prisma.booking.create({
      data: {
        ref: `GC-P${randomUUID().slice(0, 5).toUpperCase()}`,
        userId: actorId,
        tripId,
        departureId: departure.id,
        adults: 1,
        children: 0,
        currency: "INR",
        pricePerAdult: 10000,
        pricePerChild: 0,
        totalAmount: 10000,
        status: "PENDING",
        paymentStatus: "UNPAID",
        contactName: "Dashboard Pending",
        contactEmail: "dash-pending@test.local",
        contactPhone: "+919876543210",
        createdAt: new Date(Date.now() - 2 * 86_400_000),
      },
      select: { id: true, ref: true },
    });
    bookingIds.push(pending.id);

    const enquiryId = randomUUID();
    enquiryIds.push(enquiryId);
    await prisma.enquiry.create({
      data: {
        id: enquiryId,
        ref: `ENQ-D-${enquiryId.slice(0, 6)}`,
        name: "Dashboard Enquiry",
        email: "dash-enquiry@test.local",
        message: "Hello from dashboard test",
        source: "CONTACT",
        status: "NEW",
      },
    });

    const noDepartureTrip = await prisma.trip.create({
      data: {
        slug: `dash-no-dep-${randomUUID().slice(0, 8)}`,
        countryId,
        title: "Dashboard No Departure Trip",
        route: "Nowhere",
        summary: "Temp trip",
        about: "Temp trip",
        heroImage: "/images/hero-boat.jpg",
        nights: 1,
        days: 2,
        status: "DRAFT",
      },
      select: { id: true },
    });
    tempTripIds.push(noDepartureTrip.id);

    const audit = await prisma.auditLog.create({
      data: {
        actorId,
        action: "trip.update",
        entity: "trip",
        entityId: tripId,
        meta: {},
      },
      select: { id: true },
    });
    auditIds.push(audit.id);

    const data = await getDashboardData({
      range: "30d",
      from: "",
      to: "",
      currency: "INR",
    });
    const card = (key: string) => data.cards.find((item) => item.key === key);

    expect(card("bookings")?.value).toBe("2");
    expect(card("revenue")?.value).toBe("₹10,000");
    expect(card("pending")?.value).toBe("1");
    expect(card("outstanding")?.value).toBe("₹20,000");
    expect(card("enquiries")?.value).toBe("1");
    expect(card("avg")?.value).toBe("₹20,000");
    expect(data.trend.bookings.reduce((sum, value) => sum + value, 0)).toBe(2);

    expect(data.statusSlices.find((slice) => slice.label === "Pending")?.value).toBe(1);
    expect(data.statusSlices.find((slice) => slice.label === "Confirmed")?.value).toBe(1);
    expect(data.countrySlices.find((slice) => slice.country === "India")?.bookings).toBe(2);
    expect(data.recentBookings.some((row) => row.id === confirmed.id)).toBe(true);
    expect(data.topTrips[0]?.tripId).toBe(tripId);
    expect(data.enquiries.new).toBeGreaterThanOrEqual(1);

    expect(data.attention.stalePending.some((row) => row.id === pending.id)).toBe(true);
    expect(
      data.attention.upcomingUnpaid.some(
        (row) => row.id === confirmed.id && row.balanceDue === 20000
      )
    ).toBe(true);
    expect(
      data.attention.lowSeats.some(
        (row) => row.departureId === departure.id && row.seatsLeft === 2
      )
    ).toBe(true);
    expect(
      data.attention.noOpenDepartures.some((row) => row.id === noDepartureTrip.id)
    ).toBe(true);
    expect(data.activity.some((row) => row.action === "trip.update")).toBe(true);

    const jpy = await getDashboardData({
      range: "30d",
      from: "",
      to: "",
      currency: "JPY",
    });
    const jpyCard = (key: string) => jpy.cards.find((item) => item.key === key);
    expect(jpyCard("bookings")?.value).toBe("2");
    expect(jpyCard("revenue")?.value).toBe("¥0");
    expect(jpyCard("outstanding")?.value).toBe("¥0");
    expect(jpyCard("avg")?.value).toBe("¥0");

    const sevenDays = await getDashboardData({
      range: "7d",
      from: "",
      to: "",
      currency: "INR",
    });
    expect(sevenDays.params.from).not.toBe(data.params.from);
    expect(sevenDays.trend.labels.length).toBe(7);
  });
});
