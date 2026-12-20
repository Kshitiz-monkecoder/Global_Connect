import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import type {
  AdminAlertItem,
  AdminSearchResults,
  AdminShellCounts,
} from "@/types/admin";

export const emptyAdminShellCounts: AdminShellCounts = {
  pendingBookings: 0,
  newEnquiries: 0,
  latestPendingBookings: [],
  latestNewEnquiries: [],
};

export const emptyAdminSearchResults: AdminSearchResults = {
  bookings: [],
  trips: [],
  users: [],
  enquiries: [],
};

function capitalize(value: string): string {
  return value.length > 0
    ? `${value[0].toUpperCase()}${value.slice(1).toLowerCase()}`
    : value;
}

export async function getAdminShellCounts(): Promise<AdminShellCounts> {
  if (!isDatabaseConfigured()) return emptyAdminShellCounts;

  try {
    const prisma = getPrisma();
    const [pendingBookings, newEnquiries, latestBookings, latestEnquiries] =
      await Promise.all([
        prisma.booking.count({ where: { status: "PENDING" } }),
        prisma.enquiry.count({ where: { status: "NEW" } }),
        prisma.booking.findMany({
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            ref: true,
            contactName: true,
            createdAt: true,
          },
        }),
        prisma.enquiry.findMany({
          where: { status: "NEW" },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            ref: true,
            name: true,
            createdAt: true,
          },
        }),
      ]);

    const latestPendingBookings: AdminAlertItem[] = latestBookings.map(
      (booking) => ({
        id: booking.id,
        kind: "booking",
        title: `Booking ${booking.ref}`,
        subtitle: booking.contactName,
        href: `/admin/bookings/${booking.id}`,
        createdAt: booking.createdAt.toISOString(),
      })
    );

    const latestNewEnquiries: AdminAlertItem[] = latestEnquiries.map(
      (enquiry) => ({
        id: enquiry.id,
        kind: "enquiry",
        title: enquiry.ref ? `Enquiry ${enquiry.ref}` : "New enquiry",
        subtitle: enquiry.name,
        href: `/admin/enquiries${enquiry.ref ? `?q=${encodeURIComponent(enquiry.ref)}` : ""}`,
        createdAt: enquiry.createdAt.toISOString(),
      })
    );

    return {
      pendingBookings,
      newEnquiries,
      latestPendingBookings,
      latestNewEnquiries,
    };
  } catch {
    return emptyAdminShellCounts;
  }
}

export async function searchAdminRecords(
  query: string
): Promise<AdminSearchResults> {
  const q = query.trim();
  if (!q || !isDatabaseConfigured()) return emptyAdminSearchResults;

  try {
    const prisma = getPrisma();
    const [bookings, trips, users, enquiries] = await Promise.all([
      prisma.booking.findMany({
        where: {
          OR: [
            { ref: { contains: q, mode: "insensitive" } },
            { contactName: { contains: q, mode: "insensitive" } },
            { contactEmail: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          ref: true,
          contactName: true,
          contactEmail: true,
          status: true,
        },
      }),
      prisma.trip.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, title: true, slug: true, status: true },
      }),
      prisma.profile.findMany({
        where: {
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { fullName: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, email: true, fullName: true, role: true },
      }),
      prisma.enquiry.findMany({
        where: {
          OR: [
            { ref: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          ref: true,
          name: true,
          email: true,
          status: true,
        },
      }),
    ]);

    return {
      bookings: bookings.map((booking) => ({
        id: booking.id,
        label: booking.ref,
        sublabel: `${booking.contactName} · ${capitalize(booking.status)}`,
        href: `/admin/bookings/${booking.id}`,
      })),
      trips: trips.map((trip) => ({
        id: trip.id,
        label: trip.title,
        sublabel: `${trip.slug} · ${capitalize(trip.status)}`,
        href: `/admin/trips/${trip.id}`,
      })),
      users: users.map((user) => ({
        id: user.id,
        label: user.fullName ?? user.email ?? "User",
        sublabel: `${user.email ?? "No email"} · ${
          user.role === "admin" ? "Admin" : "Client"
        }`,
        href: `/admin/users?q=${encodeURIComponent(user.email ?? user.fullName ?? "")}`,
      })),
      enquiries: enquiries.map((enquiry) => ({
        id: enquiry.id,
        label: enquiry.ref ?? enquiry.name,
        sublabel: `${enquiry.name} · ${enquiry.email}`,
        href: `/admin/enquiries?q=${encodeURIComponent(enquiry.ref ?? enquiry.name)}`,
      })),
    };
  } catch {
    return emptyAdminSearchResults;
  }
}
