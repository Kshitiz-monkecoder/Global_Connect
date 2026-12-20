import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { formatMoney } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import {
  resolveDashboardRange,
  type DashboardParams,
} from "@/lib/admin/dashboard";
import { balanceDue } from "@/server/domain/payments";
import { getSiteSetting } from "@/server/queries/catalog";
import type {
  DashboardCard,
  DashboardData,
  DashboardEnquiryOverview,
  DashboardTopTrip,
} from "@/types/admin-dashboard";

interface BookingBucketRow {
  bucket: string;
  bookings: number;
  pending: number;
  value_sum: bigint | number;
  value_count: number;
  outstanding: bigint | number;
}

interface PaymentBucketRow {
  bucket: string;
  net: bigint | number;
}

interface CountRow {
  bucket: string;
  count: number;
}

interface BookingAggregateRow {
  bookings: number;
  pending: number;
  value_sum: bigint | number;
  value_count: number;
  outstanding: bigint | number;
}

interface NetRow {
  net: bigint | number;
}

interface CurrencyNetRow {
  currency: string;
  net: bigint | number;
}

interface StatusRow {
  status: string;
  count: number;
}

interface CountryRow {
  country: string;
  bookings: number;
}

interface TopTripRow {
  tripId: string;
  title: string;
  bookings: number;
  revenue: bigint | number;
}

interface LowSeatRow {
  departureId: string;
  tripId: string;
  tripTitle: string;
  startDate: Date | string;
  seatsLeft: number;
}

function num(value: bigint | number | null | undefined): number {
  return Number(value ?? 0);
}

function changeFor(
  current: number,
  previous: number
): { change: string; direction: "up" | "down" | "flat" } {
  if (previous === 0) {
    return current === 0
      ? { change: "0%", direction: "flat" }
      : { change: "New", direction: "up" };
  }
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.round(pct * 10) / 10;
  return {
    change: `${rounded > 0 ? "+" : ""}${rounded}%`,
    direction: rounded > 0 ? "up" : rounded < 0 ? "down" : "flat",
  };
}

function emptyData(params: DashboardParams): DashboardData {
  const range = resolveDashboardRange(params);
  return {
    params: {
      range: range.range,
      from: range.from,
      to: range.to,
      currency: params.currency,
      granularity: range.granularity,
    },
    cards: [
      { key: "bookings", label: "Bookings", value: "0", change: "0%", direction: "flat", spark: [], icon: "Package", tone: "green" },
      { key: "revenue", label: "Confirmed revenue", value: formatMoney(0, params.currency), change: "0%", direction: "flat", spark: [], icon: "CircleDollarSign", tone: "blue" },
      { key: "pending", label: "Pending bookings", value: "0", change: "0%", direction: "flat", spark: [], icon: "Clock", tone: "orange" },
      { key: "outstanding", label: "Outstanding dues", value: formatMoney(0, params.currency), change: "0%", direction: "flat", spark: [], icon: "Wallet", tone: "purple" },
      { key: "enquiries", label: "New enquiries", value: "0", change: "0%", direction: "flat", spark: [], icon: "MessageSquare", tone: "purple" },
      { key: "avg", label: "Average booking value", value: formatMoney(0, params.currency), change: "0%", direction: "flat", spark: [], icon: "Ticket", tone: "blue" },
    ],
    trend: { labels: range.buckets.map((b) => b.label), bookings: range.buckets.map(() => 0), revenue: range.buckets.map(() => 0) },
    statusSlices: [],
    countrySlices: [],
    recentBookings: [],
    attention: { stalePending: [], upcomingUnpaid: [], noOpenDepartures: [], lowSeats: [] },
    enquiries: { total: 0, new: 0, inProgress: 0, resolved: 0, recent: [] },
    topTrips: [],
    activity: [],
    approxCombinedInr: null,
    fxJpyPerInr: null,
  };
}

export async function getDashboardData(
  params: DashboardParams
): Promise<DashboardData> {
  if (!isDatabaseConfigured()) return emptyData(params);

  try {
    const prisma = getPrisma();
    const range = resolveDashboardRange(params);
    const currency = params.currency;
    const unit = range.granularity;
    const bucketKeys = range.buckets.map((bucket) => bucket.key);
    const indexOf = new Map(bucketKeys.map((key, index) => [key, index]));
    const zeroArray = () => range.buckets.map(() => 0);

    const now = new Date();
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const in14Days = new Date(today);
    in14Days.setUTCDate(in14Days.getUTCDate() + 14);
    const staleBefore = new Date(now.getTime() - 86_400_000);

    const [
      bookingBucketRows,
      paymentBucketRows,
      enquiryBucketRows,
      prevBookingRows,
      prevPaymentRows,
      prevEnquiryRows,
      currencyNetRows,
      statusRows,
      countryRows,
      recentBookings,
      stalePending,
      upcomingUnpaidRows,
      noOpenDepartures,
      lowSeatRows,
      enquiryStatusRows,
      recentEnquiries,
      topTripRows,
      recentActivity,
      fxSetting,
    ] = await Promise.all([
      prisma.$queryRaw<BookingBucketRow[]>`
        select to_char(date_trunc(${unit}, b.created_at at time zone 'Asia/Kolkata'), 'YYYY-MM-DD') as bucket,
               count(*)::int as bookings,
               count(*) filter (where b.status = 'PENDING')::int as pending,
               coalesce(sum(case when b.currency::text = ${currency} and b.status <> 'CANCELLED' then b.total_amount else 0 end), 0)::bigint as value_sum,
               count(*) filter (where b.currency::text = ${currency} and b.status <> 'CANCELLED')::int as value_count,
               coalesce(sum(case when b.status = 'CONFIRMED' and b.currency::text = ${currency} then greatest(b.total_amount - coalesce(p.net, 0), 0) else 0 end), 0)::bigint as outstanding
        from public.bookings b
        left join (
          select booking_id, sum(case when kind = 'PAYMENT' then amount else -amount end) as net
          from public.payments group by booking_id
        ) p on p.booking_id = b.id
        where b.created_at >= ${range.startUtc} and b.created_at < ${range.endUtc}
        group by 1 order by 1
      `,
      prisma.$queryRaw<PaymentBucketRow[]>`
        select to_char(date_trunc(${unit}, paid_at at time zone 'Asia/Kolkata'), 'YYYY-MM-DD') as bucket,
               coalesce(sum(case when kind = 'PAYMENT' then amount else -amount end), 0)::bigint as net
        from public.payments
        where currency::text = ${currency}
          and paid_at >= ${range.startUtc} and paid_at < ${range.endUtc}
        group by 1 order by 1
      `,
      prisma.$queryRaw<CountRow[]>`
        select to_char(date_trunc(${unit}, created_at at time zone 'Asia/Kolkata'), 'YYYY-MM-DD') as bucket,
               count(*)::int as count
        from public.enquiries
        where created_at >= ${range.startUtc} and created_at < ${range.endUtc}
        group by 1 order by 1
      `,
      prisma.$queryRaw<BookingAggregateRow[]>`
        select count(*)::int as bookings,
               count(*) filter (where b.status = 'PENDING')::int as pending,
               coalesce(sum(case when b.currency::text = ${currency} and b.status <> 'CANCELLED' then b.total_amount else 0 end), 0)::bigint as value_sum,
               count(*) filter (where b.currency::text = ${currency} and b.status <> 'CANCELLED')::int as value_count,
               coalesce(sum(case when b.status = 'CONFIRMED' and b.currency::text = ${currency} then greatest(b.total_amount - coalesce(p.net, 0), 0) else 0 end), 0)::bigint as outstanding
        from public.bookings b
        left join (
          select booking_id, sum(case when kind = 'PAYMENT' then amount else -amount end) as net
          from public.payments group by booking_id
        ) p on p.booking_id = b.id
        where b.created_at >= ${range.prevStartUtc} and b.created_at < ${range.prevEndUtc}
      `,
      prisma.$queryRaw<NetRow[]>`
        select coalesce(sum(case when kind = 'PAYMENT' then amount else -amount end), 0)::bigint as net
        from public.payments
        where currency::text = ${currency}
          and paid_at >= ${range.prevStartUtc} and paid_at < ${range.prevEndUtc}
      `,
      prisma.$queryRaw<NetRow[]>`
        select count(*)::bigint as net
        from public.enquiries
        where created_at >= ${range.prevStartUtc} and created_at < ${range.prevEndUtc}
      `,
      prisma.$queryRaw<CurrencyNetRow[]>`
        select currency::text as currency,
               coalesce(sum(case when kind = 'PAYMENT' then amount else -amount end), 0)::bigint as net
        from public.payments
        where paid_at >= ${range.startUtc} and paid_at < ${range.endUtc}
        group by currency
      `,
      prisma.$queryRaw<StatusRow[]>`
        select status::text as status, count(*)::int as count
        from public.bookings
        where created_at >= ${range.startUtc} and created_at < ${range.endUtc}
        group by status
      `,
      prisma.$queryRaw<CountryRow[]>`
        select c.name as country, count(*)::int as bookings
        from public.bookings b
        join public.trips t on t.id = b.trip_id
        join public.countries c on c.id = t.country_id
        where b.created_at >= ${range.startUtc} and b.created_at < ${range.endUtc}
        group by c.name order by 2 desc
      `,
      prisma.booking.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          ref: true,
          contactName: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          currency: true,
          createdAt: true,
          trip: { select: { title: true } },
        },
      }),
      prisma.booking.findMany({
        where: { status: "PENDING", createdAt: { lt: staleBefore } },
        orderBy: { createdAt: "asc" },
        take: 5,
        select: { id: true, ref: true, contactName: true, createdAt: true },
      }),
      prisma.booking.findMany({
        where: {
          status: "CONFIRMED",
          departure: { startDate: { gte: today, lte: in14Days } },
        },
        orderBy: { departure: { startDate: "asc" } },
        take: 25,
        select: {
          id: true,
          ref: true,
          contactName: true,
          currency: true,
          totalAmount: true,
          paymentStatus: true,
          departure: { select: { startDate: true } },
          payments: { select: { kind: true, amount: true } },
        },
      }),
      prisma.trip.findMany({
        where: {
          status: { in: ["DRAFT", "PUBLISHED"] },
          departures: {
            none: { status: "OPEN", startDate: { gte: today } },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, title: true, status: true },
      }),
      prisma.$queryRaw<LowSeatRow[]>`
        select d.id as "departureId",
               d.trip_id as "tripId",
               t.title as "tripTitle",
               d.start_date as "startDate",
               (d.seats_total - d.seats_booked)::int as "seatsLeft"
        from public.departures d
        join public.trips t on t.id = d.trip_id
        where d.status = 'OPEN'
          and d.start_date >= current_date
          and (d.seats_total - d.seats_booked) <= 3
        order by d.start_date asc
        limit 5
      `,
      prisma.enquiry.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.enquiry.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          ref: true,
          name: true,
          source: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.$queryRaw<TopTripRow[]>`
        select t.id as "tripId",
               t.title,
               count(*)::int as bookings,
               coalesce(sum(case when b.currency::text = ${currency} and b.status <> 'CANCELLED' then b.total_amount else 0 end), 0)::bigint as revenue
        from public.bookings b
        join public.trips t on t.id = b.trip_id
        where b.created_at >= ${range.startUtc} and b.created_at < ${range.endUtc}
        group by t.id, t.title
        order by bookings desc, t.title asc
        limit 5
      `,
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          action: true,
          entity: true,
          createdAt: true,
          actor: { select: { fullName: true, email: true } },
        },
      }),
      getSiteSetting<unknown>("fx"),
    ]);

    const bookingsSeries = zeroArray();
    const revenueSeries = zeroArray();
    const pendingSeries = zeroArray();
    const outstandingSeries = zeroArray();
    const enquirySeries = zeroArray();
    const avgSeries = zeroArray();

    let totalBookings = 0;
    let totalPending = 0;
    let totalValueSum = 0;
    let totalValueCount = 0;
    let totalOutstanding = 0;

    for (const row of bookingBucketRows) {
      const index = indexOf.get(row.bucket);
      if (index === undefined) continue;
      bookingsSeries[index] += row.bookings;
      pendingSeries[index] += row.pending;
      const valueSum = num(row.value_sum);
      const valueCount = row.value_count;
      outstandingSeries[index] += num(row.outstanding);
      avgSeries[index] = valueCount > 0 ? Math.round(valueSum / valueCount) : 0;
      totalBookings += row.bookings;
      totalPending += row.pending;
      totalValueSum += valueSum;
      totalValueCount += valueCount;
      totalOutstanding += num(row.outstanding);
    }

    let totalRevenue = 0;
    for (const row of paymentBucketRows) {
      const index = indexOf.get(row.bucket);
      if (index === undefined) continue;
      const net = num(row.net);
      revenueSeries[index] += net;
      totalRevenue += net;
    }

    let totalEnquiries = 0;
    for (const row of enquiryBucketRows) {
      const index = indexOf.get(row.bucket);
      if (index === undefined) continue;
      enquirySeries[index] += row.count;
      totalEnquiries += row.count;
    }

    const prevBookings = prevBookingRows[0];
    const prevRevenue = num(prevPaymentRows[0]?.net);
    const prevEnquiries = num(prevEnquiryRows[0]?.net);
    const prevAvg =
      prevBookings && prevBookings.value_count > 0
        ? Math.round(num(prevBookings.value_sum) / prevBookings.value_count)
        : 0;

    const currentAvg =
      totalValueCount > 0 ? Math.round(totalValueSum / totalValueCount) : 0;

    const bookingChange = changeFor(totalBookings, prevBookings?.bookings ?? 0);
    const revenueChange = changeFor(totalRevenue, prevRevenue);
    const pendingChange = changeFor(totalPending, prevBookings?.pending ?? 0);
    const outstandingChange = changeFor(
      totalOutstanding,
      num(prevBookings?.outstanding)
    );
    const enquiryChange = changeFor(totalEnquiries, prevEnquiries);
    const avgChange = changeFor(currentAvg, prevAvg);

    const cards: DashboardCard[] = [
      {
        key: "bookings",
        label: "Bookings",
        value: String(totalBookings),
        ...bookingChange,
        spark: bookingsSeries,
        icon: "Package",
        tone: "green",
      },
      {
        key: "revenue",
        label: "Confirmed revenue",
        value: formatMoney(totalRevenue, currency),
        ...revenueChange,
        spark: revenueSeries,
        icon: "CircleDollarSign",
        tone: "blue",
      },
      {
        key: "pending",
        label: "Pending bookings",
        value: String(totalPending),
        ...pendingChange,
        spark: pendingSeries,
        icon: "Clock",
        tone: "orange",
      },
      {
        key: "outstanding",
        label: "Outstanding dues",
        value: formatMoney(totalOutstanding, currency),
        ...outstandingChange,
        spark: outstandingSeries,
        icon: "Wallet",
        tone: "purple",
      },
      {
        key: "enquiries",
        label: "New enquiries",
        value: String(totalEnquiries),
        ...enquiryChange,
        spark: enquirySeries,
        icon: "MessageSquare",
        tone: "purple",
      },
      {
        key: "avg",
        label: "Average booking value",
        value: formatMoney(currentAvg, currency),
        ...avgChange,
        spark: avgSeries,
        icon: "Ticket",
        tone: "blue",
      },
    ];

    const statusColors: Record<string, string> = {
      PENDING: "#f59e0b",
      CONFIRMED: "#10b981",
      COMPLETED: "#0ea5e9",
      CANCELLED: "#ef4444",
    };
    const statusLabels: Record<string, string> = {
      PENDING: "Pending",
      CONFIRMED: "Confirmed",
      COMPLETED: "Completed",
      CANCELLED: "Cancelled",
    };
    const statusMap = new Map(statusRows.map((row) => [row.status, row.count]));
    const statusSlices = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map(
      (status) => ({
        label: statusLabels[status] ?? status,
        value: statusMap.get(status) ?? 0,
        color: statusColors[status] ?? "#94a3b8",
      })
    );

    const countryMap = new Map(countryRows.map((row) => [row.country, row.bookings]));
    const countrySlices = [
      { country: "India", bookings: countryMap.get("India") ?? 0, color: "#f97316" },
      { country: "Japan", bookings: countryMap.get("Japan") ?? 0, color: "#6366f1" },
    ];

    const upcomingUnpaid = upcomingUnpaidRows
      .map((booking) => ({
        id: booking.id,
        ref: booking.ref,
        contactName: booking.contactName,
        departureDate: booking.departure.startDate.toISOString(),
        balanceDue: balanceDue(booking.totalAmount, booking.payments),
        currency: booking.currency,
      }))
      .filter((booking) => booking.balanceDue > 0)
      .slice(0, 5);

    const enquiryOverview: DashboardEnquiryOverview = {
      total: 0,
      new: 0,
      inProgress: 0,
      resolved: 0,
      recent: recentEnquiries.map((enquiry) => ({
        id: enquiry.id,
        ref: enquiry.ref,
        name: enquiry.name,
        source: enquiry.source,
        status: enquiry.status,
        createdAt: enquiry.createdAt.toISOString(),
      })),
    };
    for (const row of enquiryStatusRows) {
      enquiryOverview.total += row._count._all;
      if (row.status === "NEW") enquiryOverview.new = row._count._all;
      if (row.status === "IN_PROGRESS")
        enquiryOverview.inProgress = row._count._all;
      if (row.status === "RESOLVED") enquiryOverview.resolved = row._count._all;
    }

    const topTrips: DashboardTopTrip[] = topTripRows.map((row) => ({
      tripId: row.tripId,
      title: row.title,
      bookings: row.bookings,
      revenue: num(row.revenue),
    }));

    let fxJpyPerInr: number | null = null;
    if (fxSetting && typeof fxSetting === "object" && !Array.isArray(fxSetting)) {
      const rate = (fxSetting as Record<string, unknown>).jpyPerInr;
      if (typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
        fxJpyPerInr = rate;
      }
    }
    let approxCombinedInr: number | null = null;
    if (fxJpyPerInr) {
      const netMap = new Map(
        currencyNetRows.map((row) => [row.currency, num(row.net)])
      );
      const inrNet = netMap.get("INR") ?? 0;
      const jpyNet = netMap.get("JPY") ?? 0;
      approxCombinedInr = Math.round(inrNet + jpyNet / fxJpyPerInr);
    }

    return {
      params: {
        range: range.range,
        from: range.from,
        to: range.to,
        currency,
        granularity: range.granularity,
      },
      cards,
      trend: {
        labels: range.buckets.map((bucket) => bucket.label),
        bookings: bookingsSeries,
        revenue: revenueSeries,
      },
      statusSlices,
      countrySlices,
      recentBookings: recentBookings.map((booking) => ({
        id: booking.id,
        ref: booking.ref,
        contactName: booking.contactName,
        tripTitle: booking.trip.title,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        amount: booking.totalAmount,
        currency: booking.currency,
        createdAt: booking.createdAt.toISOString(),
      })),
      attention: {
        stalePending: stalePending.map((booking) => ({
          id: booking.id,
          ref: booking.ref,
          contactName: booking.contactName,
          createdAt: booking.createdAt.toISOString(),
          days: Math.max(
            1,
            Math.floor((now.getTime() - booking.createdAt.getTime()) / 86_400_000)
          ),
        })),
        upcomingUnpaid,
        noOpenDepartures: noOpenDepartures.map((trip) => ({
          id: trip.id,
          title: trip.title,
          status: trip.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
        })),
        lowSeats: lowSeatRows.map((row) => ({
          departureId: row.departureId,
          tripId: row.tripId,
          tripTitle: row.tripTitle,
          startDate: new Date(row.startDate).toISOString(),
          seatsLeft: row.seatsLeft,
        })),
      },
      enquiries: enquiryOverview,
      topTrips,
      activity: recentActivity.map((log) => ({
        id: log.id,
        action: log.action,
        entity: log.entity,
        createdAt: log.createdAt.toISOString(),
        actorName: log.actor.fullName ?? log.actor.email ?? "Admin",
      })),
      approxCombinedInr,
      fxJpyPerInr,
    };
  } catch {
    return emptyData(params);
  }
}
