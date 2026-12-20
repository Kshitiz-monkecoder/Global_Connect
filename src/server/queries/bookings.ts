import "server-only";
import type { BookingView } from "@/types/booking";
import { canViewBooking, type BookingViewer } from "@/server/domain/bookingAccess";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";

export async function getBookingByRefForViewer(
  ref: string,
  viewer: BookingViewer
): Promise<BookingView | null> {
  if (!isDatabaseConfigured()) return null;

  const booking = await getPrisma().booking.findUnique({
    where: { ref },
    select: {
      ref: true,
      userId: true,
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
          amount: true,
          kind: true,
          method: true,
          currency: true,
          reference: true,
          paidAt: true,
        },
      },
      review: {
        select: {
          id: true,
          rating: true,
          title: true,
          body: true,
          status: true,
        },
      },
      _count: { select: { payments: true } },
    },
  });

  if (!booking) return null;
  if (!canViewBooking(booking.userId, viewer)) return null;

  return {
    ref: booking.ref,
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
    createdAt: booking.createdAt.toISOString(),
    departureDate: booking.departure.startDate.toISOString(),
    trip: {
      slug: booking.trip.slug,
      title: booking.trip.title,
      route: booking.trip.route,
      heroImage: booking.trip.heroImage,
      countryName: booking.trip.country.name,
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
      amount: payment.amount,
      kind: payment.kind,
      method: payment.method,
      currency: payment.currency,
      reference: payment.reference,
      paidAt: payment.paidAt.toISOString(),
    })),
    paymentCount: booking._count.payments,
    review: booking.review,
  };
}
