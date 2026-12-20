import "server-only";
import type { Prisma } from "@prisma/client";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import {
  ADMIN_PAGE_SIZE,
  type EnquiriesListParams,
  type NewsletterListParams,
  type ReviewsListParams,
  type UsersListParams,
} from "@/lib/admin/management";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AdminEnquiryDetail,
  AdminEnquiryListResult,
  AdminEnquiryStats,
  AdminReviewListResult,
  AdminReviewStats,
  AdminTripRatingRow,
  AdminUserDetail,
  AdminUserListResult,
  AdminUserStats,
  NewsletterListResult,
} from "@/types/admin-m15";

async function lastSignInsFor(ids: string[]): Promise<Map<string, string | null>> {
  const map = new Map<string, string | null>();
  if (ids.length === 0) return map;
  try {
    const admin = createAdminClient();
    const results = await Promise.all(
      ids.map(async (id) => {
        try {
          const { data } = await admin.auth.admin.getUserById(id);
          return [id, data.user?.last_sign_in_at ?? null] as const;
        } catch {
          return [id, null] as const;
        }
      })
    );
    for (const [id, value] of results) map.set(id, value);
  } catch {
    for (const id of ids) map.set(id, null);
  }
  return map;
}

export async function getAdminUserStats(): Promise<AdminUserStats> {
  const empty = { total: 0, clients: 0, admins: 0, disabled: 0 };
  if (!isDatabaseConfigured()) return empty;
  try {
    const prisma = getPrisma();
    const [total, clients, admins, disabled] = await Promise.all([
      prisma.profile.count(),
      prisma.profile.count({ where: { role: "user" } }),
      prisma.profile.count({ where: { role: "admin" } }),
      prisma.profile.count({ where: { isActive: false } }),
    ]);
    return { total, clients, admins, disabled };
  } catch {
    return empty;
  }
}

export async function getAdminUsers(
  params: UsersListParams
): Promise<AdminUserListResult> {
  const empty = {
    rows: [],
    total: 0,
    page: 1,
    pageSize: ADMIN_PAGE_SIZE,
    totalPages: 1,
  };
  if (!isDatabaseConfigured()) return empty;

  try {
    const prisma = getPrisma();
    const where: Prisma.ProfileWhereInput = {};
    if (params.q) {
      where.OR = [
        { email: { contains: params.q, mode: "insensitive" } },
        { fullName: { contains: params.q, mode: "insensitive" } },
        { phone: { contains: params.q, mode: "insensitive" } },
      ];
    }
    if (params.role) where.role = params.role;
    if (params.status === "active") where.isActive = true;
    if (params.status === "disabled") where.isActive = false;

    const total = await prisma.profile.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
    const page = Math.min(Math.max(1, params.page), totalPages);
    const profiles = await prisma.profile.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    const ids = profiles.map((profile) => profile.id);

    const [counts, spendRows, signIns] = await Promise.all([
      ids.length
        ? prisma.booking.groupBy({
            by: ["userId"],
            where: { userId: { in: ids } },
            _count: { _all: true },
          })
        : Promise.resolve([]),
      ids.length
        ? prisma.booking.groupBy({
            by: ["userId", "currency"],
            where: {
              userId: { in: ids },
              status: { in: ["CONFIRMED", "COMPLETED"] },
            },
            _sum: { totalAmount: true },
          })
        : Promise.resolve([]),
      lastSignInsFor(ids),
    ]);

    const countMap = new Map(
      counts.map((row) => [row.userId, row._count._all])
    );
    const spendMap = new Map<string, { INR: number; JPY: number }>();
    for (const row of spendRows) {
      const entry = spendMap.get(row.userId) ?? { INR: 0, JPY: 0 };
      if (row.currency === "INR") entry.INR = row._sum.totalAmount ?? 0;
      if (row.currency === "JPY") entry.JPY = row._sum.totalAmount ?? 0;
      spendMap.set(row.userId, entry);
    }

    return {
      rows: profiles.map((profile) => ({
        id: profile.id,
        email: profile.email ?? "",
        fullName: profile.fullName ?? "",
        avatarUrl: profile.avatarUrl,
        phone: profile.phone,
        role: profile.role === "admin" ? "admin" : "user",
        isActive: profile.isActive,
        createdAt: profile.createdAt.toISOString(),
        lastSignInAt: signIns.get(profile.id) ?? null,
        bookingsCount: countMap.get(profile.id) ?? 0,
        spend: spendMap.get(profile.id) ?? { INR: 0, JPY: 0 },
      })),
      total,
      page,
      pageSize: ADMIN_PAGE_SIZE,
      totalPages,
    };
  } catch {
    return empty;
  }
}

export async function getAdminUserDetail(
  userId: string
): Promise<AdminUserDetail | null> {
  if (!isDatabaseConfigured()) return null;

  try {
    const prisma = getPrisma();
    const profile = await prisma.profile.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        bookings: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            ref: true,
            status: true,
            paymentStatus: true,
            currency: true,
            totalAmount: true,
            departure: { select: { startDate: true } },
            trip: { select: { title: true } },
          },
        },
        enquiries: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            ref: true,
            source: true,
            status: true,
            createdAt: true,
            message: true,
          },
        },
      },
    });
    if (!profile) return null;

    const [count, spendRows, signIns] = await Promise.all([
      prisma.booking.count({ where: { userId } }),
      prisma.booking.groupBy({
        by: ["currency"],
        where: {
          userId,
          status: { in: ["CONFIRMED", "COMPLETED"] },
        },
        _sum: { totalAmount: true },
      }),
      lastSignInsFor([userId]),
    ]);
    const spend = { INR: 0, JPY: 0 };
    for (const row of spendRows) {
      if (row.currency === "INR") spend.INR = row._sum.totalAmount ?? 0;
      if (row.currency === "JPY") spend.JPY = row._sum.totalAmount ?? 0;
    }

    return {
      id: profile.id,
      email: profile.email ?? "",
      fullName: profile.fullName ?? "",
      avatarUrl: profile.avatarUrl,
      phone: profile.phone,
      role: profile.role === "admin" ? "admin" : "user",
      isActive: profile.isActive,
      createdAt: profile.createdAt.toISOString(),
      lastSignInAt: signIns.get(userId) ?? null,
      bookingsCount: count,
      spend,
      bookings: profile.bookings.map((booking) => ({
        id: booking.id,
        ref: booking.ref,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        currency: booking.currency,
        totalAmount: booking.totalAmount,
        departureDate: booking.departure.startDate.toISOString(),
        tripTitle: booking.trip.title,
      })),
      enquiries: profile.enquiries.map((enquiry) => ({
        id: enquiry.id,
        ref: enquiry.ref,
        source: enquiry.source,
        status: enquiry.status,
        createdAt: enquiry.createdAt.toISOString(),
        message: enquiry.message,
      })),
    };
  } catch {
    return null;
  }
}

function enquiryWhere(params: EnquiriesListParams): Prisma.EnquiryWhereInput {
  const where: Prisma.EnquiryWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.source) where.source = params.source;
  if (params.q) {
    where.OR = [
      { ref: { contains: params.q, mode: "insensitive" } },
      { name: { contains: params.q, mode: "insensitive" } },
      { email: { contains: params.q, mode: "insensitive" } },
      { phone: { contains: params.q, mode: "insensitive" } },
      { message: { contains: params.q, mode: "insensitive" } },
    ];
  }
  return where;
}

export async function getAdminEnquiryStats(): Promise<AdminEnquiryStats> {
  const empty = { total: 0, new: 0, inProgress: 0, resolved: 0 };
  if (!isDatabaseConfigured()) return empty;
  try {
    const grouped = await getPrisma().enquiry.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    const stats = { ...empty };
    for (const row of grouped) {
      stats.total += row._count._all;
      if (row.status === "NEW") stats.new = row._count._all;
      if (row.status === "IN_PROGRESS") stats.inProgress = row._count._all;
      if (row.status === "RESOLVED") stats.resolved = row._count._all;
    }
    return stats;
  } catch {
    return empty;
  }
}

export async function getAdminEnquiries(
  params: EnquiriesListParams
): Promise<AdminEnquiryListResult> {
  const empty = { rows: [], total: 0, page: 1, pageSize: ADMIN_PAGE_SIZE, totalPages: 1 };
  if (!isDatabaseConfigured()) return empty;
  try {
    const prisma = getPrisma();
    const where = enquiryWhere(params);
    const total = await prisma.enquiry.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
    const page = Math.min(Math.max(1, params.page), totalPages);
    const rows = await prisma.enquiry.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        ref: true,
        name: true,
        email: true,
        phone: true,
        source: true,
        status: true,
        createdAt: true,
        message: true,
        tripId: true,
        trip: { select: { title: true } },
        userId: true,
      },
    });
    return {
      rows: rows.map((row) => ({
        id: row.id,
        ref: row.ref,
        name: row.name,
        email: row.email,
        phone: row.phone,
        source: row.source,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        messagePreview: row.message.replace(/\s+/g, " ").slice(0, 140),
        tripId: row.tripId,
        tripTitle: row.trip?.title ?? null,
        userId: row.userId,
      })),
      total,
      page,
      pageSize: ADMIN_PAGE_SIZE,
      totalPages,
    };
  } catch {
    return empty;
  }
}

export async function getAdminEnquiryDetail(
  id: string
): Promise<AdminEnquiryDetail | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const prisma = getPrisma();
    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      select: {
        id: true,
        ref: true,
        name: true,
        email: true,
        phone: true,
        source: true,
        status: true,
        message: true,
        adminNotes: true,
        createdAt: true,
        updatedAt: true,
        trip: { select: { id: true, title: true, slug: true } },
        user: { select: { id: true, fullName: true, email: true } },
      },
    });
    if (!enquiry) return null;
    const latestBooking = enquiry.user
      ? await prisma.booking.findFirst({
          where: { userId: enquiry.user.id },
          orderBy: { createdAt: "desc" },
          select: { id: true, ref: true },
        })
      : null;
    return {
      ...enquiry,
      createdAt: enquiry.createdAt.toISOString(),
      updatedAt: enquiry.updatedAt.toISOString(),
      latestBooking,
    };
  } catch {
    return null;
  }
}

export async function getNewsletterSubscribers(
  params: NewsletterListParams
): Promise<NewsletterListResult> {
  const empty = { rows: [], total: 0, page: 1, pageSize: ADMIN_PAGE_SIZE, totalPages: 1 };
  if (!isDatabaseConfigured()) return empty;
  try {
    const prisma = getPrisma();
    const where: Prisma.NewsletterSubscriberWhereInput = params.q
      ? { email: { contains: params.q, mode: "insensitive" } }
      : {};
    const total = await prisma.newsletterSubscriber.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
    const page = Math.min(Math.max(1, params.page), totalPages);
    const rows = await prisma.newsletterSubscriber.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: { id: true, email: true, createdAt: true },
    });
    return {
      rows: rows.map((row) => ({
        id: row.id,
        email: row.email,
        createdAt: row.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize: ADMIN_PAGE_SIZE,
      totalPages,
    };
  } catch {
    return empty;
  }
}

export async function getAdminReviewStats(): Promise<AdminReviewStats> {
  const empty = { total: 0, pending: 0, approved: 0, hidden: 0, averageRating: 0 };
  if (!isDatabaseConfigured()) return empty;
  try {
    const prisma = getPrisma();
    const [grouped, avg] = await Promise.all([
      prisma.review.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.review.aggregate({
        where: { status: "APPROVED" },
        _avg: { rating: true },
      }),
    ]);
    const stats = { ...empty, averageRating: avg._avg.rating ?? 0 };
    for (const row of grouped) {
      stats.total += row._count._all;
      if (row.status === "PENDING") stats.pending = row._count._all;
      if (row.status === "APPROVED") stats.approved = row._count._all;
      if (row.status === "HIDDEN") stats.hidden = row._count._all;
    }
    return stats;
  } catch {
    return empty;
  }
}

export async function getAdminReviews(
  params: ReviewsListParams
): Promise<AdminReviewListResult> {
  const empty = { rows: [], total: 0, page: 1, pageSize: ADMIN_PAGE_SIZE, totalPages: 1 };
  if (!isDatabaseConfigured()) return empty;
  try {
    const prisma = getPrisma();
    const where: Prisma.ReviewWhereInput = {};
    if (params.status) where.status = params.status;
    if (params.q) {
      where.OR = [
        { body: { contains: params.q, mode: "insensitive" } },
        { title: { contains: params.q, mode: "insensitive" } },
        { user: { fullName: { contains: params.q, mode: "insensitive" } } },
        { user: { email: { contains: params.q, mode: "insensitive" } } },
        { trip: { title: { contains: params.q, mode: "insensitive" } } },
      ];
    }
    const total = await prisma.review.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
    const page = Math.min(Math.max(1, params.page), totalPages);
    const rows = await prisma.review.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        rating: true,
        title: true,
        body: true,
        status: true,
        createdAt: true,
        user: { select: { fullName: true, email: true } },
        trip: {
          select: {
            id: true,
            title: true,
            slug: true,
            country: { select: { slug: true } },
          },
        },
        booking: { select: { id: true, ref: true } },
      },
    });
    return {
      rows: rows.map((row) => ({
        id: row.id,
        rating: row.rating,
        title: row.title,
        body: row.body,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        customerName: row.user.fullName ?? "Traveller",
        customerEmail: row.user.email ?? "",
        tripId: row.trip.id,
        tripTitle: row.trip.title,
        tripSlug: row.trip.slug,
        bookingId: row.booking.id,
        bookingRef: row.booking.ref,
      })),
      total,
      page,
      pageSize: ADMIN_PAGE_SIZE,
      totalPages,
    };
  } catch {
    return empty;
  }
}

export async function getAdminTripRatingTables(): Promise<{
  topRated: AdminTripRatingRow[];
  mostReviewed: AdminTripRatingRow[];
}> {
  if (!isDatabaseConfigured()) return { topRated: [], mostReviewed: [] };
  try {
    const prisma = getPrisma();
    const select = {
      id: true,
      slug: true,
      title: true,
      ratingAvg: true,
      reviewCount: true,
    } as const;
    const [topRated, mostReviewed] = await Promise.all([
      prisma.trip.findMany({
        where: { reviewCount: { gt: 0 } },
        orderBy: [{ ratingAvg: "desc" }, { reviewCount: "desc" }],
        take: 5,
        select,
      }),
      prisma.trip.findMany({
        where: { reviewCount: { gt: 0 } },
        orderBy: [{ reviewCount: "desc" }, { ratingAvg: "desc" }],
        take: 5,
        select,
      }),
    ]);
    return { topRated, mostReviewed };
  } catch {
    return { topRated: [], mostReviewed: [] };
  }
}
