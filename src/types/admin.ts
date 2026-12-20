export type TrendDirection = "up" | "down";
export type StatTone = "green" | "blue" | "purple" | "orange" | "red";

export interface AdminStat {
  id: string;
  label: string;
  value: string;
  change: string;
  direction: TrendDirection;
  /** Override the trend colour (e.g. red for a rising "bad" metric). */
  trendTone?: "green" | "orange" | "red";
  icon: string;
  tone: StatTone;
  spark: number[];
}

export type BookingStatus = "Confirmed" | "Pending" | "Cancelled" | "Refunded";

export interface AdminBooking {
  id: string;
  title: string;
  date: string;
  status: BookingStatus;
  amount: string;
  image: string;
}

export type PaymentStatus = "Paid" | "Pending" | "Failed";

/** A full row in the admin Bookings table. */
export interface BookingRow {
  id: string;
  customerName: string;
  customerEmail: string;
  packageTitle: string;
  image: string;
  destination: string;
  travelDate: string;
  nights: number;
  amount: string;
  status: BookingStatus;
  payment: PaymentStatus;
  type: string;
}

export interface EnquiryStat {
  id: string;
  label: string;
  count: number;
  change: string;
  direction: TrendDirection;
  icon: string;
  tone: StatTone;
}

export type PackageCategory =
  | "International"
  | "Domestic"
  | "Honeymoon"
  | "Adventure"
  | "Group";

export type PackageStatus = "Active" | "Inactive";

/** A package card in the admin Packages grid. */
export interface AdminPackage {
  id: string;
  title: string;
  destination: string;
  country: string;
  duration: string;
  inclusions: string;
  price: string;
  priceValue: number;
  originalPrice: string;
  status: PackageStatus;
  rating: number;
  reviews: number;
  category: PackageCategory;
  image: string;
}

export interface FeaturedPackage {
  title: string;
  location: string;
  inclusions: string[];
  price: string;
  originalPrice: string;
  discount: string;
  image: string;
}

export type HotelType = "Luxury" | "Premium" | "Mid-range" | "Budget";
export type HotelStatus = "Active" | "Pending" | "Inactive";

/** A hotel listing in the admin Hotels page. */
export interface AdminHotel {
  id: string;
  name: string;
  location: string;
  city: string;
  type: HotelType;
  rating: number;
  reviews: number;
  price: string;
  priceValue: number;
  status: HotelStatus;
  image: string;
}

export type TransferType =
  | "Airport Transfer"
  | "Hotel Transfer"
  | "Local Transfer";
export type TransferStatus = "Completed" | "Pending" | "Cancelled";

/** A transfer booking row in the admin Transfers page. */
export interface AdminTransfer {
  id: string;
  image: string;
  customerName: string;
  customerEmail: string;
  route: string;
  type: TransferType;
  dateTime: string;
  status: TransferStatus;
}

/** A row in the Popular Routes table. */
export interface RouteStat {
  route: string;
  icon: string;
  transfers: number;
  revenue: string;
  change: string;
  direction: TrendDirection;
}

/** A row in the Top Transfer Packages table. */
export interface TransferPackageStat {
  name: string;
  image: string;
  transfers: number;
  revenue: string;
  status: string;
}

export type PaymentMethod = "UPI" | "Cards" | "Net Banking" | "Wallet";
export type PaymentRecordStatus =
  | "Completed"
  | "Pending"
  | "Failed"
  | "Refunded";

/** A segment in the Payment Methods donut. */
export interface PaymentMethodSlice {
  label: string;
  percent: number;
  amount: string;
  color: string;
}

/** A reason in the Top Refund Reasons donut. */
export interface RefundReason {
  label: string;
  percent: number;
  color: string;
}

/** A row in the Recent Refunds list. */
export interface RefundItem {
  id: string;
  date: string;
  method: string;
  amount: string;
}

/** The Payment Summary side panel. */
export interface PaymentSummaryData {
  totalCollected: string;
  change: string;
  direction: TrendDirection;
  breakdown: { label: string; value: string }[];
}

/** A transaction row in the admin Payments page. */
export interface AdminPayment {
  id: string;
  bookingId: string;
  userName: string;
  userPhone: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentRecordStatus;
  dateTime: string;
}

export type PlatformRole = "Customer" | "Agent" | "Manager";
export type UserAccountStatus = "Active" | "Pending" | "Inactive";

/** A platform user row in the admin Users page. */
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: PlatformRole;
  status: UserAccountStatus;
  joinedOn: string;
}

/** A metric in the User Activity panel. */
export interface ActivityStat {
  id: string;
  label: string;
  value: string;
  change: string;
  direction: TrendDirection;
}

/** A row in the Top Roles by Users table. */
export interface RoleCount {
  role: string;
  users: number;
  percentage: string;
}

export interface SeriesPoint {
  label: string;
  bookings: number;
  revenue: number;
}

export interface StatusSlice {
  label: string;
  value: number;
  color: string;
}

/** One line in a multi-series chart. */
export interface ChartSeries {
  label: string;
  color: string;
  values: number[];
}

/** A ranked row (top destinations / top packages). */
export interface PerformanceRow {
  name: string;
  bookings: number;
  revenue: string;
  /** Country flag code for the leading badge (destinations). */
  flag?: string;
  /** Thumbnail image for the leading badge (packages). */
  image?: string;
}

export type AdminBadgeKey = "pendingBookings" | "newEnquiries";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: string;
  badgeKey?: AdminBadgeKey;
}

export interface AdminAlertItem {
  id: string;
  kind: "booking" | "enquiry";
  title: string;
  subtitle: string;
  href: string;
  /** ISO timestamp, formatted in the client. */
  createdAt: string;
}

export interface AdminShellCounts {
  pendingBookings: number;
  newEnquiries: number;
  latestPendingBookings: AdminAlertItem[];
  latestNewEnquiries: AdminAlertItem[];
}

export interface AdminSearchItem {
  id: string;
  label: string;
  sublabel: string;
  href: string;
}

export interface AdminSearchResults {
  bookings: AdminSearchItem[];
  trips: AdminSearchItem[];
  users: AdminSearchItem[];
  enquiries: AdminSearchItem[];
}

export interface AdminDestination {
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
}

export interface AdminNavGroup {
  title: string | null;
  items: AdminNavItem[];
}

export type ReviewSentiment = "Positive" | "Neutral" | "Negative";

/** A row in the Recent Reviews table. */
export interface AdminReview {
  customer: string;
  packageName: string;
  rating: number;
  text: string;
  date: string;
  sentiment: ReviewSentiment;
}

export type EnquiryStatus = "New" | "In Progress" | "Resolved" | "Pending";

/** A row in the Recent Enquiries table. */
export interface AdminEnquiry {
  customer: string;
  interestedIn: string;
  status: EnquiryStatus;
  date: string;
}

/** A row in the Top Rated Packages table. */
export interface RatedPackage {
  name: string;
  reviews: number;
  rating: number;
}

/** A row in the Top Enquired Packages table. */
export interface EnquiredPackage {
  name: string;
  enquiries: number;
  conversion: string;
}
