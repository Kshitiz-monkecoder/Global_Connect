import "server-only";
import type { Prisma } from "@prisma/client";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import {
  BOOKING_PAGE_SIZE,
  buildAdminBookingWhere,
  type AdminBookingListParams,
} from "@/lib/admin/bookings";
import { allowedNext, canTransition } from "@/server/domain/bookingState";
import type {
  AdminBookableTrip,
  AdminBookingActivityView,
  AdminBookingClient,
  AdminBookingDepartureOption,
  AdminBookingDetail,
  AdminBookingFilterOptions,
  AdminBookingListResult,
  AdminBookingPriceOverrides,
  AdminBookingStats,
} from "@/types/admin-bookings";

function normalizeOverrides(
  value: unknown
): AdminBookingPriceOverrides | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const overrides: AdminBookingPriceOverrides = {};
  if (
    typeof record.INR === "number" &&
    Number.isFinite(record.INR) &&
    record.INR > 0
  ) {
    overrides.INR = record.INR;
  }
  if (
    typeof record.JPY === "number" &&
    Number.isFinite(record.JPY) &&
    record.JPY > 0
  ) {
    overrides.JPY = record.JPY;
  }
  return Object.keys(overrides).length > 0 ? overrides : null;
}

function toDepartureOption(row: {
  id: string;
  startDate: Date;
  seatsTotal: number;
  seatsBooked: number;
  priceOverrides: unknown;
}): AdminBookingDepartureOption {
  return {
    id: row.id,
    startDate: row.startDate.toISOString(),
    seatsTotal: row.seatsTotal,
    seatsBooked: row.seatsBooked,
    seatsLeft: Math.max(0, row.seatsTotal - row.seatsBooked),
    priceOverrides: normalizeOverrides(row.priceOverrides),
  };
}

export async function getAdminBookingStats(): Promise<AdminBookingStats> {
  const empty: AdminBookingStats = {
    total: 0,
    pending: 0,
    confirmed: 0,
    cancelled: 0,
    confirmedValue: { INR: 0, JPY: 0 },
  };
  if (!isDatabaseConfigured()) return empty;

  try {
    const prisma = getPrisma();
    const [total, pending, confirmed, cancelled, grouped] = await Promise.all([
      prisma.booking.count(),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.count({ where: { status: "CONFIRMED" } }),
      prisma.booking.count({ where: { status: "CANCELLED" } }),
      prisma.booking.groupBy({
        by: ["currency"],
        where: { status: "CONFIRMED" },
        _sum: { totalAmount: true },
      }),
    ]);

    const confirmedValue = { INR: 0, JPY: 0 };
    for (const row of grouped) {
      if (row.currency === "INR") {
        confirmedValue.INR = row._sum.totalAmount ?? 0;
      } else if (row.currency === "JPY") {
        confirmedValue.JPY = row._sum.totalAmount ?? 0;
      }
    }

    return { total, pending, confirmed, cancelled, confirmedValue };
  } catch {
    return empty;
  }
}

export async function getAdminBookings(
  params: AdminBookingListParams
): Promise<AdminBookingListResult> {
  const empty: AdminBookingListResult = {
    rows: [],
    total: 0,
    page: 1,
    pageSize: BOOKING_PAGE_SIZE,
    totalPages: 1,
  };
  if (!isDatabaseConfigured()) return empty;

  try {
    const prisma = getPrisma();
    const where = buildAdminBookingWhere(params);
    const dir = params.dir === "asc" ? "asc" : "desc";
    let orderBy: Prisma.BookingOrderByWithRelationInput[];
    switch (params.sort) {
      case "travel":
        orderBy = [{ departure: { startDate: dir } }, { createdAt: "desc" }];
        break;
      case "ref":
        orderBy = [{ ref: dir }];
        break;
      case "status":
        orderBy = [{ status: dir }, { createdAt: "desc" }];
        break;
      default:
        orderBy = [{ createdAt: dir }];
    }

    const total = await prisma.booking.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / BOOKING_PAGE_SIZE));
    const page = Math.min(Math.max(1, params.page), totalPages);
    const start = (page - 1) * BOOKING_PAGE_SIZE;

    const rows = await prisma.booking.findMany({
      where,
      orderBy,
      skip: start,
      take: BOOKING_PAGE_SIZE,
      select: {
        id: true,
        ref: true,
        status: true,
        paymentStatus: true,
        currency: true,
        totalAmount: true,
        adults: true,
        children: true,
        contactName: true,
        contactEmail: true,
        contactPhone: true,
        createdAt: true,
        departureId: true,
        departure: { select: { startDate: true } },
        trip: {
          select: {
            id: true,
            slug: true,
            title: true,
            heroImage: true,
            country: { select: { name: true, slug: true } },
          },
        },
      },
    });

    return {
      rows: rows.map((row) => ({
        id: row.id,
        ref: row.ref,
        status: row.status,
        paymentStatus: row.paymentStatus,
        currency: row.currency,
        totalAmount: row.totalAmount,
        adults: row.adults,
        children: row.children,
        contactName: row.contactName,
        contactEmail: row.contactEmail,
        contactPhone: row.contactPhone,
        createdAt: row.createdAt.toISOString(),
        departureId: row.departureId,
        departureDate: row.departure.startDate.toISOString(),
        trip: {
          id: row.trip.id,
          slug: row.trip.slug,
          title: row.trip.title,
          heroImage: row.trip.heroImage,
          countryName: row.trip.country.name,
          countrySlug: row.trip.country.slug,
        },
      })),
      total,
      page,
      pageSize: BOOKING_PAGE_SIZE,
      totalPages,
    };
  } catch {
    return empty;
  }
}

export async function getBookingFilterOptions(): Promise<AdminBookingFilterOptions> {
  if (!isDatabaseConfigured()) return { trips: [], countries: [] };

  try {
    const prisma = getPrisma();
    const [trips, countries] = await Promise.all([
      prisma.trip.findMany({
        orderBy: { title: "asc" },
        select: { id: true, title: true },
      }),
      prisma.country.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { slug: true, name: true },
      }),
    ]);
    return { trips, countries };
  } catch {
    return { trips: [], countries: [] };
  }
}

export async function getAdminBookingDetail(
  id: string
): Promise<AdminBookingDetail | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const prisma = getPrisma();
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const booking = await prisma.booking.findUnique({
      where: { id },
      select: {
        id: true,
        ref: true,
        status: true,
        paymentStatus: true,
        currency: true,
        adults: true,
        children: true,
        pricePerAdult: true,
        pricePerChild: true,
        totalAmount: true,
        contactName: true,
        contactEmail: true,
        contactPhone: true,
        specialRequests: true,
        cancelledReason: true,
        cancelledAt: true,
        createdAt: true,
        updatedAt: true,
        userId: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            avatarUrl: true,
          },
        },
        trip: {
          select: {
            id: true,
            slug: true,
            title: true,
            route: true,
            heroImage: true,
            nights: true,
            days: true,
            country: { select: { name: true, slug: true } },
            departures: {
              where: { status: "OPEN", startDate: { gte: today } },
              orderBy: { startDate: "asc" },
              select: {
                id: true,
                startDate: true,
                seatsTotal: true,
                seatsBooked: true,
                priceOverrides: true,
              },
            },
          },
        },
        departure: {
          select: {
            id: true,
            startDate: true,
            seatsTotal: true,
            seatsBooked: true,
            status: true,
            priceOverrides: true,
          },
        },
        travellers: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            fullName: true,
            age: true,
            kind: true,
            passportNumber: true,
            nationality: true,
          },
        },
        payments: {
          orderBy: { paidAt: "desc" },
          select: {
            id: true,
            currency: true,
            amount: true,
            kind: true,
            method: true,
            reference: true,
            note: true,
            paidAt: true,
            recordedBy: { select: { fullName: true, email: true } },
          },
        },
        notes: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            body: true,
            createdAt: true,
            author: { select: { fullName: true, email: true, role: true } },
          },
        },
      },
    });
    if (!booking) return null;

    const auditLogs = await prisma.auditLog.findMany({
      where: { entity: "booking", entityId: booking.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        createdAt: true,
        meta: true,
        actor: { select: { fullName: true, email: true } },
      },
    });

    const netPaid = booking.payments.reduce(
      (sum, payment) =>
        payment.kind === "PAYMENT" ? sum + payment.amount : sum - payment.amount,
      0
    );

    const activity: AdminBookingActivityView[] = auditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      createdAt: log.createdAt.toISOString(),
      meta:
        log.meta && typeof log.meta === "object" && !Array.isArray(log.meta)
          ? (log.meta as Record<string, unknown>)
          : {},
      actor: {
        fullName: log.actor.fullName,
        email: log.actor.email,
      },
    }));

    return {
      id: booking.id,
      bookingRef: booking.ref,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      currency: booking.currency,
      adults: booking.adults,
      children: booking.children,
      pricePerAdult: booking.pricePerAdult,
      pricePerChild: booking.pricePerChild,
      totalAmount: booking.totalAmount,
      contactName: booking.contactName,
      contactEmail: booking.contactEmail,
      contactPhone: booking.contactPhone,
      specialRequests: booking.specialRequests,
      cancelledReason: booking.cancelledReason,
      cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
      createdAt: booking.createdAt.toISOString(),
      updatedAt: booking.updatedAt.toISOString(),
      userId: booking.userId,
      user: {
        id: booking.user.id,
        fullName: booking.user.fullName,
        email: booking.user.email,
        phone: booking.user.phone,
        role: booking.user.role === "admin" ? "admin" : "user",
        avatarUrl: booking.user.avatarUrl,
      },
      trip: {
        id: booking.trip.id,
        slug: booking.trip.slug,
        title: booking.trip.title,
        route: booking.trip.route,
        heroImage: booking.trip.heroImage,
        nights: booking.trip.nights,
        days: booking.trip.days,
        countryName: booking.trip.country.name,
        countrySlug: booking.trip.country.slug,
        departures: booking.trip.departures.map(toDepartureOption),
      },
      departure: {
        id: booking.departure.id,
        startDate: booking.departure.startDate.toISOString(),
        seatsTotal: booking.departure.seatsTotal,
        seatsBooked: booking.departure.seatsBooked,
        seatsLeft: Math.max(
          0,
          booking.departure.seatsTotal - booking.departure.seatsBooked
        ),
        status: booking.departure.status === "OPEN" ? "OPEN" : "CLOSED",
        priceOverrides: normalizeOverrides(booking.departure.priceOverrides),
      },
      travellers: booking.travellers.map((traveller) => ({
        id: traveller.id,
        fullName: traveller.fullName,
        age: traveller.age,
        kind: traveller.kind,
        passportNumber: traveller.passportNumber,
        nationality: traveller.nationality,
      })),
      payments: booking.payments.map((payment) => ({
        id: payment.id,
        currency: payment.currency,
        amount: payment.amount,
        kind: payment.kind,
        method: payment.method,
        reference: payment.reference,
        note: payment.note,
        paidAt: payment.paidAt.toISOString(),
        recordedBy: payment.recordedBy,
      })),
      notes: booking.notes.map((note) => ({
        id: note.id,
        body: note.body,
        createdAt: note.createdAt.toISOString(),
        author: {
          fullName: note.author.fullName,
          email: note.author.email,
          role: note.author.role === "admin" ? "admin" : "user",
        },
      })),
      activity,
      allowedNext: allowedNext(booking.status),
      canComplete: canTransition(booking.status, "COMPLETED", {
        departureDate: booking.departure.startDate,
      }),
      hadPayments: netPaid > 0,
      netPaid,
      balanceDue: Math.max(0, booking.totalAmount - netPaid),
    };
  } catch {
    return null;
  }
}

export async function getAdminBookableTrips(): Promise<AdminBookableTrip[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    const prisma = getPrisma();
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const trips = await prisma.trip.findMany({
      where: {
        status: "PUBLISHED",
        country: { isActive: true },
        departures: { some: { status: "OPEN", startDate: { gte: today } } },
      },
      orderBy: { title: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        route: true,
        country: { select: { name: true } },
        prices: {
          select: { currency: true, adult: true, child: true },
        },
        departures: {
          where: { status: "OPEN", startDate: { gte: today } },
          orderBy: { startDate: "asc" },
          select: {
            id: true,
            startDate: true,
            seatsTotal: true,
            seatsBooked: true,
            priceOverrides: true,
          },
        },
      },
    });

    return trips
      .map((trip) => {
        const departures = trip.departures
          .map(toDepartureOption)
          .filter((departure) => departure.seatsLeft > 0);
        return {
          id: trip.id,
          slug: trip.slug,
          title: trip.title,
          route: trip.route,
          countryName: trip.country.name,
          prices: trip.prices.map((price) => ({
            currency: price.currency,
            adult: price.adult,
            child: price.child,
          })),
          departures,
        };
      })
      .filter((trip) => trip.departures.length > 0);
  } catch {
    return [];
  }
}

export async function findBookingClientByEmail(
  email: string
): Promise<(AdminBookingClient & { isActive: boolean }) | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const profile = await getPrisma().profile.findFirst({
      where: { email: { equals: email.trim(), mode: "insensitive" } },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
      },
    });
    if (!profile) return null;
    return {
      id: profile.id,
      email: profile.email ?? email.trim(),
      fullName: profile.fullName ?? "",
      phone: profile.phone ?? "",
      isActive: profile.isActive,
    };
  } catch {
    return null;
  }
}
