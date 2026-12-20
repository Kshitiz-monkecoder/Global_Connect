import type { Currency } from "@/config/currency";
import type { AdminBookingStatus, AdminPaymentStatus } from "@/types/admin-bookings";

export type AdminPaymentMethod =
  | "CASH"
  | "UPI"
  | "BANK_TRANSFER"
  | "CARD"
  | "OTHER";

export type AdminPaymentKind = "PAYMENT" | "REFUND";

export interface AdminPaymentListRow {
  id: string;
  bookingId: string;
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  currency: Currency;
  amount: number;
  kind: AdminPaymentKind;
  method: AdminPaymentMethod;
  reference: string | null;
  note: string | null;
  paidAt: string;
  recordedBy: {
    fullName: string | null;
    email: string | null;
  };
}

export interface AdminPaymentsListResult {
  rows: AdminPaymentListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminPaymentCurrencyStats {
  collectedThisMonth: number;
  outstandingConfirmed: number;
  refunds: number;
  unpaidConfirmed: number;
}

export type AdminPaymentStats = Record<Currency, AdminPaymentCurrencyStats>;

export interface AdminPaymentMethodSlice {
  method: AdminPaymentMethod;
  amount: number;
}

export interface AdminPaymentMonthlySeries {
  labels: string[];
  collected: number[];
  refunds: number[];
}

export interface AdminRecentRefund {
  id: string;
  bookingRef: string;
  customerName: string;
  amount: number;
  currency: Currency;
  method: AdminPaymentMethod;
  paidAt: string;
  note: string | null;
}

export interface AdminPaymentsPageData {
  rows: AdminPaymentListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stats: AdminPaymentStats;
  methodSlices: AdminPaymentMethodSlice[];
  monthly: AdminPaymentMonthlySeries;
  recentRefunds: AdminRecentRefund[];
}

export interface AdminPaymentBookingLookup {
  bookingId: string;
  ref: string;
  customerName: string;
  customerEmail: string;
  currency: Currency;
  totalAmount: number;
  netPaid: number;
  balanceDue: number;
  paymentStatus: AdminPaymentStatus;
  status: AdminBookingStatus;
}

export interface AdminPaymentReceipt {
  payment: {
    id: string;
    amount: number;
    currency: Currency;
    kind: AdminPaymentKind;
    method: AdminPaymentMethod;
    reference: string | null;
    note: string | null;
    paidAt: string;
    recordedBy: {
      fullName: string | null;
      email: string | null;
    };
  };
  booking: {
    id: string;
    ref: string;
    status: AdminBookingStatus;
    paymentStatus: AdminPaymentStatus;
    currency: Currency;
    totalAmount: number;
    pricePerAdult: number;
    pricePerChild: number;
    adults: number;
    children: number;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    createdAt: string;
    tripTitle: string;
    countryName: string;
    departureDate: string;
  };
  netPaid: number;
  balanceDue: number;
  company: {
    name: string;
    email: string;
    phone: string;
    address: string;
    website: string;
  };
}
