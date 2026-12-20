import type { Currency } from "@/config/currency";
import type { TravellerKind } from "@/config/booking";

export interface BookingPriceOption {
  currency: Currency;
  adult: number;
  child: number;
}

export interface BookingTripSummary {
  id: string;
  slug: string;
  title: string;
  route: string;
  heroImage: string;
  countryName: string;
}

export interface BookingDepartureSummary {
  id: string;
  startDate: string;
  seatsLeft: number;
  seatsTotal: number;
  priceOverrides: Partial<Record<Currency, number>> | null;
}

export interface CheckoutContactDefaults {
  name: string;
  email: string;
  phone: string;
}

export interface CheckoutData {
  trip: BookingTripSummary;
  departure: BookingDepartureSummary;
  prices: BookingPriceOption[];
  defaultCurrency: Currency;
  adults: number;
  children: number;
  contact: CheckoutContactDefaults;
}

export interface BookingPaymentView {
  id: string;
  amount: number;
  kind: "PAYMENT" | "REFUND";
  method: "CASH" | "UPI" | "BANK_TRANSFER" | "CARD" | "OTHER";
  currency: Currency;
  reference: string | null;
  paidAt: string;
}

export interface BookingTravellerView {
  id: string;
  fullName: string;
  age: number;
  kind: TravellerKind;
  passportNumber: string | null;
  nationality: string | null;
}

export interface BookingReviewView {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  status: "PENDING" | "APPROVED" | "HIDDEN";
}

export interface BookingView {
  ref: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  paymentStatus: "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED";
  currency: Currency;
  adults: number;
  children: number;
  pricePerAdult: number;
  pricePerChild: number;
  totalAmount: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string | null;
  createdAt: string;
  departureDate: string;
  trip: {
    slug: string;
    title: string;
    route: string;
    heroImage: string;
    countryName: string;
  };
  travellers: BookingTravellerView[];
  payments: BookingPaymentView[];
  paymentCount: number;
  review: BookingReviewView | null;
}

export interface AccountBookingView {
  ref: string;
  status: BookingView["status"];
  paymentStatus: BookingView["paymentStatus"];
  currency: Currency;
  adults: number;
  children: number;
  totalAmount: number;
  createdAt: string;
  departureDate: string;
  trip: {
    slug: string;
    title: string;
    route: string;
    heroImage: string;
    countryName: string;
  };
}
