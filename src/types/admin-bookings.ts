import type { Currency } from "@/config/currency";

export type AdminBookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED";

export type AdminPaymentStatus = "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED";

export type AdminPaymentMethod =
  | "CASH"
  | "UPI"
  | "BANK_TRANSFER"
  | "CARD"
  | "OTHER";

export interface AdminBookingPriceOverrides {
  INR?: number;
  JPY?: number;
}

export interface AdminBookingListRow {
  id: string;
  ref: string;
  status: AdminBookingStatus;
  paymentStatus: AdminPaymentStatus;
  currency: Currency;
  totalAmount: number;
  adults: number;
  children: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  createdAt: string;
  departureId: string;
  departureDate: string;
  trip: {
    id: string;
    slug: string;
    title: string;
    heroImage: string;
    countryName: string;
    countrySlug: string;
  };
}

export interface AdminBookingListResult {
  rows: AdminBookingListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminBookingStats {
  total: number;
  pending: number;
  confirmed: number;
  cancelled: number;
  confirmedValue: Record<Currency, number>;
}

export interface AdminBookingDepartureOption {
  id: string;
  startDate: string;
  seatsTotal: number;
  seatsBooked: number;
  seatsLeft: number;
  priceOverrides: AdminBookingPriceOverrides | null;
}

export interface AdminBookingTravellerView {
  id: string;
  fullName: string;
  age: number;
  kind: "ADULT" | "CHILD";
  passportNumber: string | null;
  nationality: string | null;
}

export interface AdminBookingPaymentView {
  id: string;
  currency: Currency;
  amount: number;
  kind: "PAYMENT" | "REFUND";
  method: AdminPaymentMethod;
  reference: string | null;
  note: string | null;
  paidAt: string;
  recordedBy: {
    fullName: string | null;
    email: string | null;
  };
}

export interface AdminBookingNoteView {
  id: string;
  body: string;
  createdAt: string;
  author: {
    fullName: string | null;
    email: string | null;
    role: "admin" | "user";
  };
}

export interface AdminBookingActivityView {
  id: string;
  action: string;
  createdAt: string;
  meta: Record<string, unknown>;
  actor: {
    fullName: string | null;
    email: string | null;
  };
}

export interface AdminBookingDetail {
  id: string;
  bookingRef: string;
  status: AdminBookingStatus;
  paymentStatus: AdminPaymentStatus;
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
  cancelledReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
  user: {
    id: string;
    fullName: string | null;
    email: string | null;
    phone: string | null;
    role: "admin" | "user";
    avatarUrl: string | null;
  };
  trip: {
    id: string;
    slug: string;
    title: string;
    route: string;
    heroImage: string;
    nights: number;
    days: number;
    countryName: string;
    countrySlug: string;
    departures: AdminBookingDepartureOption[];
  };
  departure: {
    id: string;
    startDate: string;
    seatsTotal: number;
    seatsBooked: number;
    seatsLeft: number;
    status: "OPEN" | "CLOSED";
    priceOverrides: AdminBookingPriceOverrides | null;
  };
  travellers: AdminBookingTravellerView[];
  payments: AdminBookingPaymentView[];
  notes: AdminBookingNoteView[];
  activity: AdminBookingActivityView[];
  allowedNext: AdminBookingStatus[];
  canComplete: boolean;
  hadPayments: boolean;
  netPaid: number;
  balanceDue: number;
}

export interface AdminBookableTrip {
  id: string;
  slug: string;
  title: string;
  route: string;
  countryName: string;
  prices: Array<{
    currency: Currency;
    adult: number;
    child: number;
  }>;
  departures: AdminBookingDepartureOption[];
}

export interface AdminBookingClient {
  id: string;
  email: string;
  fullName: string;
  phone: string;
}

export interface AdminBookingFilterOptions {
  trips: Array<{ id: string; title: string }>;
  countries: Array<{ slug: string; name: string }>;
}
