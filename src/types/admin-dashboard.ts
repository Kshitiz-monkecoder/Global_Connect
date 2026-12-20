import type { Currency } from "@/config/currency";
import type { DashboardGranularity, DashboardRangeId } from "@/lib/admin/dashboard";

export interface DashboardCard {
  key: string;
  label: string;
  value: string;
  change: string;
  direction: "up" | "down" | "flat";
  spark: number[];
  icon: string;
  tone: "green" | "blue" | "purple" | "orange" | "red";
}

export interface DashboardStatusSlice {
  label: string;
  value: number;
  color: string;
}

export interface DashboardCountrySlice {
  country: string;
  bookings: number;
  color: string;
}

export interface DashboardRecentBooking {
  id: string;
  ref: string;
  contactName: string;
  tripTitle: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  paymentStatus: "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED";
  amount: number;
  currency: Currency;
  createdAt: string;
}

export interface DashboardStalePending {
  id: string;
  ref: string;
  contactName: string;
  createdAt: string;
  days: number;
}

export interface DashboardUpcomingUnpaid {
  id: string;
  ref: string;
  contactName: string;
  departureDate: string;
  balanceDue: number;
  currency: Currency;
}

export interface DashboardNoDepartureTrip {
  id: string;
  title: string;
  status: "DRAFT" | "PUBLISHED";
}

export interface DashboardLowSeat {
  departureId: string;
  tripId: string;
  tripTitle: string;
  startDate: string;
  seatsLeft: number;
}

export interface DashboardEnquiryOverview {
  total: number;
  new: number;
  inProgress: number;
  resolved: number;
  recent: Array<{
    id: string;
    ref: string | null;
    name: string;
    source: "CONTACT" | "TRIP" | "PLAN";
    status: "NEW" | "IN_PROGRESS" | "RESOLVED";
    createdAt: string;
  }>;
}

export interface DashboardTopTrip {
  tripId: string;
  title: string;
  bookings: number;
  revenue: number;
}

export interface DashboardActivity {
  id: string;
  action: string;
  entity: string;
  createdAt: string;
  actorName: string;
}

export interface DashboardData {
  params: {
    range: DashboardRangeId;
    from: string;
    to: string;
    currency: Currency;
    granularity: DashboardGranularity;
  };
  cards: DashboardCard[];
  trend: {
    labels: string[];
    bookings: number[];
    revenue: number[];
  };
  statusSlices: DashboardStatusSlice[];
  countrySlices: DashboardCountrySlice[];
  recentBookings: DashboardRecentBooking[];
  attention: {
    stalePending: DashboardStalePending[];
    upcomingUnpaid: DashboardUpcomingUnpaid[];
    noOpenDepartures: DashboardNoDepartureTrip[];
    lowSeats: DashboardLowSeat[];
  };
  enquiries: DashboardEnquiryOverview;
  topTrips: DashboardTopTrip[];
  activity: DashboardActivity[];
  approxCombinedInr: number | null;
  fxJpyPerInr: number | null;
}
