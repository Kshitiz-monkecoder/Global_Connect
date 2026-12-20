import type { Currency } from "@/config/currency";

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  phone: string | null;
  role: "user" | "admin";
  isActive: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  bookingsCount: number;
  spend: Record<Currency, number>;
}

export interface AdminUserListResult {
  rows: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminUserStats {
  total: number;
  clients: number;
  admins: number;
  disabled: number;
}

export interface AdminUserDetail extends AdminUserRow {
  bookings: Array<{
    id: string;
    ref: string;
    status: string;
    paymentStatus: string;
    currency: Currency;
    totalAmount: number;
    departureDate: string;
    tripTitle: string;
  }>;
  enquiries: Array<{
    id: string;
    ref: string | null;
    source: string;
    status: string;
    createdAt: string;
    message: string;
  }>;
}

export interface AdminEnquiryRow {
  id: string;
  ref: string | null;
  name: string;
  email: string;
  phone: string | null;
  source: "CONTACT" | "TRIP" | "PLAN";
  status: "NEW" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  messagePreview: string;
  tripId: string | null;
  tripTitle: string | null;
  userId: string | null;
}

export interface AdminEnquiryListResult {
  rows: AdminEnquiryRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminEnquiryStats {
  total: number;
  new: number;
  inProgress: number;
  resolved: number;
}

export interface AdminEnquiryDetail {
  id: string;
  ref: string | null;
  name: string;
  email: string;
  phone: string | null;
  source: "CONTACT" | "TRIP" | "PLAN";
  status: "NEW" | "IN_PROGRESS" | "RESOLVED";
  message: string;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  trip: { id: string; title: string; slug: string } | null;
  user: { id: string; fullName: string | null; email: string | null } | null;
  latestBooking: { id: string; ref: string } | null;
}

export interface NewsletterSubscriberRow {
  id: string;
  email: string;
  createdAt: string;
}

export interface NewsletterListResult {
  rows: NewsletterSubscriberRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminReviewRow {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  status: "PENDING" | "APPROVED" | "HIDDEN";
  createdAt: string;
  customerName: string;
  customerEmail: string;
  tripId: string;
  tripTitle: string;
  tripSlug: string;
  bookingId: string;
  bookingRef: string;
}

export interface AdminReviewListResult {
  rows: AdminReviewRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminReviewStats {
  total: number;
  pending: number;
  approved: number;
  hidden: number;
  averageRating: number;
}

export interface AdminTripRatingRow {
  id: string;
  slug: string;
  title: string;
  ratingAvg: number;
  reviewCount: number;
}
