export type StatusSlice = {
  label: string;
  value: number;
  color: string;
};

/** One line in a multi-series chart. */
export type ChartSeries = {
  label: string;
  color: string;
  values: number[];
};

export type AdminBadgeKey = "pendingBookings" | "newEnquiries";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: string;
  badgeKey?: AdminBadgeKey;
};

export type AdminNavGroup = {
  title: string | null;
  items: AdminNavItem[];
};

export type AdminAlertItem = {
  id: string;
  kind: "booking" | "enquiry";
  title: string;
  subtitle: string;
  href: string;
  /** ISO timestamp, formatted in the client. */
  createdAt: string;
};

export type AdminShellCounts = {
  pendingBookings: number;
  newEnquiries: number;
  latestPendingBookings: AdminAlertItem[];
  latestNewEnquiries: AdminAlertItem[];
};

export type AdminSearchItem = {
  id: string;
  label: string;
  sublabel: string;
  href: string;
};

export type AdminSearchResults = {
  bookings: AdminSearchItem[];
  trips: AdminSearchItem[];
  users: AdminSearchItem[];
  enquiries: AdminSearchItem[];
};

export type AdminDestination = {
  id: string;
  slug: string;
  name: string;
  code: string;
  tagline: string;
  description: string;
  heroImage: string;
  cardImage: string;
  bestTime: string;
  visaNote: string;
  isActive: boolean;
  sortOrder: number;
  publishedTrips: number;
  draftTrips: number;
};

export type EnquiryStatus = "New" | "In Progress" | "Resolved" | "Pending";
