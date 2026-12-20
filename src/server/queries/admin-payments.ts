import "server-only";
import type { Currency } from "@/config/currency";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import {
  PAYMENT_PAGE_SIZE,
  buildAdminPaymentWhere,
  type AdminPaymentListParams,
} from "@/lib/admin/payments";
import {
  balanceDue,
  computeNetPaid,
} from "@/server/domain/payments";
import { getSiteSetting } from "@/server/queries/catalog";
import type {
  AdminPaymentBookingLookup,
  AdminPaymentCurrencyStats,
  AdminPaymentListRow,
  AdminPaymentsListResult,
  AdminPaymentMethodSlice,
  AdminPaymentMonthlySeries,
  AdminPaymentReceipt,
  AdminPaymentStats,
  AdminRecentRefund,
} from "@/types/admin-payments";

interface OutstandingRow {
  currency: string;
  outstanding: bigint | number;
  unpaid_count: bigint | number;
}

interface MonthlyRow {
  month: string;
  collected: bigint | number;
  refunds: bigint | number;
}

function emptyCurrencyStats(): AdminPaymentCurrencyStats {
  return {
    collectedThisMonth: 0,
    outstandingConfirmed: 0,
    refunds: 0,
    unpaidConfirmed: 0,
  };
}

export async function getAdminPaymentStats(): Promise<AdminPaymentStats> {
  const stats: AdminPaymentStats = {
    INR: emptyCurrencyStats(),
    JPY: emptyCurrencyStats(),
  };
  if (!isDatabaseConfigured()) return stats;

  try {
    const prisma = getPrisma();
    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );
    const nextMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
    );

    const [outstandingRows, inrMonthly, jpyMonthly, inrRefunds, jpyRefunds] =
      await Promise.all([
        prisma.$queryRaw<OutstandingRow[]>`
          select b.currency::text as currency,
                 coalesce(sum(greatest(b.total_amount - coalesce(p.net, 0), 0)), 0)::bigint as outstanding,
                 count(*) filter (where coalesce(p.net, 0) <= 0)::int as unpaid_count
          from public.bookings b
          left join (
            select booking_id,
                   sum(case when kind = 'PAYMENT' then amount else -amount end) as net
            from public.payments
            group by booking_id
          ) p on p.booking_id = b.id
          where b.status = 'CONFIRMED'
          group by b.currency
        `,
        prisma.payment.groupBy({
          by: ["kind"],
          where: {
            currency: "INR",
            paidAt: { gte: monthStart, lt: nextMonth },
          },
          _sum: { amount: true },
        }),
        prisma.payment.groupBy({
          by: ["kind"],
          where: {
            currency: "JPY",
            paidAt: { gte: monthStart, lt: nextMonth },
          },
          _sum: { amount: true },
        }),
        prisma.payment.aggregate({
          where: { currency: "INR", kind: "REFUND" },
          _sum: { amount: true },
        }),
        prisma.payment.aggregate({
          where: { currency: "JPY", kind: "REFUND" },
          _sum: { amount: true },
        }),
      ]);

    const monthlyNet = (rows: typeof inrMonthly) => {
      const payments =
        rows.find((row) => row.kind === "PAYMENT")?._sum.amount ?? 0;
      const refunds = rows.find((row) => row.kind === "REFUND")?._sum.amount ?? 0;
      return payments - refunds;
    };
    stats.INR.collectedThisMonth = monthlyNet(inrMonthly);
    stats.JPY.collectedThisMonth = monthlyNet(jpyMonthly);
    stats.INR.refunds = inrRefunds._sum.amount ?? 0;
    stats.JPY.refunds = jpyRefunds._sum.amount ?? 0;

    for (const row of outstandingRows) {
      if (row.currency !== "INR" && row.currency !== "JPY") continue;
      stats[row.currency].outstandingConfirmed = Number(row.outstanding ?? 0);
      stats[row.currency].unpaidConfirmed = Number(row.unpaid_count ?? 0);
    }

    return stats;
  } catch {
    return stats;
  }
}

export async function getAdminPaymentsList(
  params: AdminPaymentListParams
): Promise<AdminPaymentsListResult> {
  const empty: AdminPaymentsListResult = {
    rows: [],
    total: 0,
    page: 1,
    pageSize: PAYMENT_PAGE_SIZE,
    totalPages: 1,
  };
  if (!isDatabaseConfigured()) return empty;

  try {
    const prisma = getPrisma();
    const where = buildAdminPaymentWhere(params);
    const total = await prisma.payment.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / PAYMENT_PAGE_SIZE));
    const page = Math.min(Math.max(1, params.page), totalPages);
    const start = (page - 1) * PAYMENT_PAGE_SIZE;

    const rows = await prisma.payment.findMany({
      where,
      orderBy: { paidAt: "desc" },
      skip: start,
      take: PAYMENT_PAGE_SIZE,
      select: {
        id: true,
        amount: true,
        currency: true,
        kind: true,
        method: true,
        reference: true,
        note: true,
        paidAt: true,
        booking: {
          select: {
            id: true,
            ref: true,
            contactName: true,
            contactEmail: true,
          },
        },
        recordedBy: { select: { fullName: true, email: true } },
      },
    });

    const mapped: AdminPaymentListRow[] = rows.map((row) => ({
      id: row.id,
      bookingId: row.booking.id,
      bookingRef: row.booking.ref,
      customerName: row.booking.contactName,
      customerEmail: row.booking.contactEmail,
      currency: row.currency,
      amount: row.amount,
      kind: row.kind,
      method: row.method,
      reference: row.reference,
      note: row.note,
      paidAt: row.paidAt.toISOString(),
      recordedBy: {
        fullName: row.recordedBy.fullName,
        email: row.recordedBy.email,
      },
    }));

    return {
      rows: mapped,
      total,
      page,
      pageSize: PAYMENT_PAGE_SIZE,
      totalPages,
    };
  } catch {
    return empty;
  }
}

export async function getAdminPaymentMethodSlices(
  currency: Currency
): Promise<AdminPaymentMethodSlice[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    const grouped = await getPrisma().payment.groupBy({
      by: ["method"],
      where: { currency, kind: "PAYMENT" },
      _sum: { amount: true },
    });
    return grouped
      .map((row) => ({
        method: row.method,
        amount: row._sum.amount ?? 0,
      }))
      .filter((slice) => slice.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  } catch {
    return [];
  }
}

export async function getAdminPaymentMonthlySeries(
  currency: Currency
): Promise<AdminPaymentMonthlySeries> {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - index), 1)
    );
    return {
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
    };
  });
  const empty: AdminPaymentMonthlySeries = {
    labels: months.map((month) => month.label),
    collected: months.map(() => 0),
    refunds: months.map(() => 0),
  };
  if (!isDatabaseConfigured()) return empty;

  try {
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
    );
    const rows = await getPrisma().$queryRaw<MonthlyRow[]>`
      select to_char(date_trunc('month', paid_at at time zone 'UTC'), 'YYYY-MM') as month,
             coalesce(sum(case when kind = 'PAYMENT' then amount else 0 end), 0)::bigint as collected,
             coalesce(sum(case when kind = 'REFUND' then amount else 0 end), 0)::bigint as refunds
      from public.payments
      where currency::text = ${currency}
        and paid_at >= ${start}
      group by 1
      order by 1
    `;
    const byMonth = new Map(
      rows.map((row) => [
        row.month,
        {
          collected: Number(row.collected ?? 0),
          refunds: Number(row.refunds ?? 0),
        },
      ])
    );
    return {
      labels: months.map((month) => month.label),
      collected: months.map((month) => byMonth.get(month.key)?.collected ?? 0),
      refunds: months.map((month) => byMonth.get(month.key)?.refunds ?? 0),
    };
  } catch {
    return empty;
  }
}

export async function getAdminRecentRefunds(): Promise<AdminRecentRefund[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    const rows = await getPrisma().payment.findMany({
      where: { kind: "REFUND" },
      orderBy: { paidAt: "desc" },
      take: 5,
      select: {
        id: true,
        amount: true,
        currency: true,
        method: true,
        paidAt: true,
        note: true,
        booking: { select: { ref: true, contactName: true } },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      bookingRef: row.booking.ref,
      customerName: row.booking.contactName,
      amount: row.amount,
      currency: row.currency,
      method: row.method,
      paidAt: row.paidAt.toISOString(),
      note: row.note,
    }));
  } catch {
    return [];
  }
}

export async function getAdminPaymentsPageData(
  params: AdminPaymentListParams,
  chartCurrency: Currency
): Promise<{
  list: AdminPaymentsListResult;
  stats: AdminPaymentStats;
  methodSlices: AdminPaymentMethodSlice[];
  monthly: AdminPaymentMonthlySeries;
  recentRefunds: AdminRecentRefund[];
}> {
  const [list, stats, methodSlices, monthly, recentRefunds] = await Promise.all([
    getAdminPaymentsList(params),
    getAdminPaymentStats(),
    getAdminPaymentMethodSlices(chartCurrency),
    getAdminPaymentMonthlySeries(chartCurrency),
    getAdminRecentRefunds(),
  ]);
  return { list, stats, methodSlices, monthly, recentRefunds };
}

export async function getPaymentBookingLookupByRef(
  ref: string
): Promise<AdminPaymentBookingLookup | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const booking = await getPrisma().booking.findUnique({
      where: { ref: ref.trim() },
      select: {
        id: true,
        ref: true,
        status: true,
        paymentStatus: true,
        currency: true,
        totalAmount: true,
        contactName: true,
        contactEmail: true,
        payments: { select: { kind: true, amount: true } },
      },
    });
    if (!booking) return null;
    const netPaid = computeNetPaid(booking.payments);
    return {
      bookingId: booking.id,
      ref: booking.ref,
      customerName: booking.contactName,
      customerEmail: booking.contactEmail,
      currency: booking.currency,
      totalAmount: booking.totalAmount,
      netPaid,
      balanceDue: balanceDue(booking.totalAmount, booking.payments),
      paymentStatus: booking.paymentStatus,
      status: booking.status,
    };
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function getAdminPaymentReceipt(
  paymentId: string
): Promise<AdminPaymentReceipt | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const prisma = getPrisma();
    const [payment, contactSetting] = await Promise.all([
      prisma.payment.findUnique({
        where: { id: paymentId },
        select: {
          id: true,
          amount: true,
          currency: true,
          kind: true,
          method: true,
          reference: true,
          note: true,
          paidAt: true,
          recordedBy: { select: { fullName: true, email: true } },
          booking: {
            select: {
              id: true,
              ref: true,
              status: true,
              paymentStatus: true,
              currency: true,
              totalAmount: true,
              pricePerAdult: true,
              pricePerChild: true,
              adults: true,
              children: true,
              contactName: true,
              contactEmail: true,
              contactPhone: true,
              createdAt: true,
              trip: {
                select: {
                  title: true,
                  country: { select: { name: true } },
                },
              },
              departure: { select: { startDate: true } },
              payments: { select: { kind: true, amount: true } },
            },
          },
        },
      }),
      getSiteSetting<unknown>("contact"),
    ]);
    if (!payment) return null;

    const contact = isRecord(contactSetting) ? contactSetting : {};
    const netPaid = computeNetPaid(payment.booking.payments);

    return {
      payment: {
        id: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        kind: payment.kind,
        method: payment.method,
        reference: payment.reference,
        note: payment.note,
        paidAt: payment.paidAt.toISOString(),
        recordedBy: payment.recordedBy,
      },
      booking: {
        id: payment.booking.id,
        ref: payment.booking.ref,
        status: payment.booking.status,
        paymentStatus: payment.booking.paymentStatus,
        currency: payment.booking.currency,
        totalAmount: payment.booking.totalAmount,
        pricePerAdult: payment.booking.pricePerAdult,
        pricePerChild: payment.booking.pricePerChild,
        adults: payment.booking.adults,
        children: payment.booking.children,
        contactName: payment.booking.contactName,
        contactEmail: payment.booking.contactEmail,
        contactPhone: payment.booking.contactPhone,
        createdAt: payment.booking.createdAt.toISOString(),
        tripTitle: payment.booking.trip.title,
        countryName: payment.booking.trip.country.name,
        departureDate: payment.booking.departure.startDate.toISOString(),
      },
      netPaid,
      balanceDue: Math.max(0, payment.booking.totalAmount - netPaid),
      company: {
        name: "MGR Global Connect",
        email: asString(contact.email) || asString(contact.supportEmail),
        phone: asString(contact.phone),
        address: asString(contact.address),
        website: asString(contact.website),
      },
    };
  } catch {
    return null;
  }
}
