import "server-only";
import type { Currency } from "@/config/currency";
import { getAccountState } from "@/lib/auth/guards";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import { toTripCardView } from "@/server/queries/catalog";
import { tripCardSelect } from "@/server/queries/_select";
import type { AccountBookingView } from "@/types/booking";
import type { TripCardView } from "@/types/catalog";

export async function getUserBookings(
  userId: string
): Promise<AccountBookingView[]> {
  if (!isDatabaseConfigured()) return [];

  const rows = await getPrisma().booking.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      ref: true,
      status: true,
      paymentStatus: true,
      currency: true,
      adults: true,
      children: true,
      totalAmount: true,
      createdAt: true,
      departure: { select: { startDate: true } },
      trip: {
        select: {
          slug: true,
          title: true,
          route: true,
          heroImage: true,
          country: { select: { name: true } },
        },
      },
    },
  });

  return rows.map((row) => ({
    ref: row.ref,
    status: row.status,
    paymentStatus: row.paymentStatus,
    currency: row.currency,
    adults: row.adults,
    children: row.children,
    totalAmount: row.totalAmount,
    createdAt: row.createdAt.toISOString(),
    departureDate: row.departure.startDate.toISOString(),
    trip: {
      slug: row.trip.slug,
      title: row.trip.title,
      route: row.trip.route,
      heroImage: row.trip.heroImage,
      countryName: row.trip.country.name,
    },
  }));
}

export async function getUserWishlist(
  userId: string,
  currency: Currency
): Promise<TripCardView[]> {
  if (!isDatabaseConfigured()) return [];

  const rows = await getPrisma().wishlistItem.findMany({
    where: {
      userId,
      trip: {
        status: "PUBLISHED",
        country: { isActive: true },
        prices: { some: { currency } },
      },
    },
    orderBy: { createdAt: "desc" },
    select: { trip: { select: tripCardSelect } },
  });

  return rows
    .map((row) => toTripCardView(row.trip, currency))
    .filter((trip): trip is TripCardView => trip !== null);
}

export async function getWishlistTripIds(userId: string): Promise<string[]> {
  if (!isDatabaseConfigured()) return [];
  const rows = await getPrisma().wishlistItem.findMany({
    where: { userId },
    select: { tripId: true },
  });
  return rows.map((row) => row.tripId);
}

export async function getWishlistIdsForCurrentUser(): Promise<string[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const state = await getAccountState();
    if (!state.user) return [];
    return await getWishlistTripIds(state.user.id);
  } catch {
    return [];
  }
}
