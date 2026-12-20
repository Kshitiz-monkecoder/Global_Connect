import type { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { assertAdmin } from "@/lib/auth/guards";
import { createCsvStream } from "@/lib/admin/csv";
import { formatDate, formatMoney } from "@/lib/format";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BOOKING_STATUSES = new Set(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"]);
const PAYMENT_STATUSES = new Set(["UNPAID", "PARTIAL", "PAID", "REFUNDED"]);
const TRIP_STATUSES = new Set(["DRAFT", "PUBLISHED", "ARCHIVED"]);
const CURRENCIES = new Set(["INR", "JPY"]);

function unauthorizedResponse(error: string): Response {
  const unauthenticated =
    error === messages.common.authRequired() ||
    error === messages.auth.accountDisabled();
  return Response.json(
    { error },
    { status: unauthenticated ? 401 : 403 }
  );
}

async function* bookingRows(
  where: Prisma.BookingWhereInput
): AsyncGenerator<Array<string | number | null>> {
  let cursor: string | undefined;

  for (;;) {
    const batch = await getPrisma().booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 500,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        ref: true,
        contactName: true,
        contactEmail: true,
        contactPhone: true,
        adults: true,
        children: true,
        currency: true,
        totalAmount: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        trip: { select: { title: true } },
        departure: { select: { startDate: true } },
      },
    });

    if (batch.length === 0) break;

    for (const booking of batch) {
      yield [
        booking.ref,
        booking.contactName,
        booking.contactEmail,
        booking.contactPhone,
        booking.trip.title,
        formatDate(booking.departure.startDate),
        booking.adults,
        booking.children,
        booking.currency,
        formatMoney(booking.totalAmount, booking.currency),
        booking.status,
        booking.paymentStatus,
        formatDate(booking.createdAt),
      ];
    }

    if (batch.length < 500) break;
    cursor = batch[batch.length - 1].id;
  }
}

async function* tripRows(
  where: Prisma.TripWhereInput
): AsyncGenerator<Array<string | number | null>> {
  let cursor: string | undefined;

  for (;;) {
    const batch = await getPrisma().trip.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 500,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        nights: true,
        days: true,
        featured: true,
        createdAt: true,
        country: { select: { name: true } },
        prices: { select: { currency: true, adult: true } },
      },
    });

    if (batch.length === 0) break;

    for (const trip of batch) {
      const inr = trip.prices.find((price) => price.currency === "INR");
      const jpy = trip.prices.find((price) => price.currency === "JPY");
      yield [
        trip.slug,
        trip.title,
        trip.country.name,
        trip.status,
        trip.nights,
        trip.days,
        trip.featured ? "Yes" : "No",
        inr ? formatMoney(inr.adult, "INR") : "",
        jpy ? formatMoney(jpy.adult, "JPY") : "",
        formatDate(trip.createdAt),
      ];
    }

    if (batch.length < 500) break;
    cursor = batch[batch.length - 1].id;
  }
}

/**
 * Authenticated server-side CSV export. It reads every row matching the
 * filters (not just the visible page) and streams batches of 500.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const guard = await assertAdmin();
  if (!guard.ok) return unauthorizedResponse(guard.error);

  const params = request.nextUrl.searchParams;
  const dataset = params.get("dataset");

  if (dataset === "bookings") {
    const q = params.get("q")?.trim();
    const status = params.get("status");
    const paymentStatus = params.get("paymentStatus");
    const currency = params.get("currency");

    const where: Prisma.BookingWhereInput = {};
    if (q) {
      where.OR = [
        { ref: { contains: q, mode: "insensitive" } },
        { contactName: { contains: q, mode: "insensitive" } },
        { contactEmail: { contains: q, mode: "insensitive" } },
        { contactPhone: { contains: q, mode: "insensitive" } },
      ];
    }
    if (status && BOOKING_STATUSES.has(status)) {
      where.status = status as Prisma.BookingWhereInput["status"];
    }
    if (paymentStatus && PAYMENT_STATUSES.has(paymentStatus)) {
      where.paymentStatus =
        paymentStatus as Prisma.BookingWhereInput["paymentStatus"];
    }
    if (currency && CURRENCIES.has(currency)) {
      where.currency = currency as Prisma.BookingWhereInput["currency"];
    }

    return createCsvStream(
      [
        "Ref",
        "Customer",
        "Email",
        "Phone",
        "Trip",
        "Departure",
        "Adults",
        "Children",
        "Currency",
        "Total",
        "Status",
        "Payment",
        "Created",
      ],
      bookingRows(where),
      "bookings.csv"
    );
  }

  if (dataset === "trips") {
    const q = params.get("q")?.trim();
    const status = params.get("status");
    const country = params.get("country")?.trim();

    const where: Prisma.TripWhereInput = {};
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { route: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
      ];
    }
    if (status && TRIP_STATUSES.has(status)) {
      where.status = status as Prisma.TripWhereInput["status"];
    }
    if (country) {
      where.country = { slug: country };
    }

    return createCsvStream(
      [
        "Slug",
        "Title",
        "Country",
        "Status",
        "Nights",
        "Days",
        "Featured",
        "Price INR",
        "Price JPY",
        "Created",
      ],
      tripRows(where),
      "trips.csv"
    );
  }

  return Response.json({ error: "Unknown export dataset" }, { status: 400 });
}
