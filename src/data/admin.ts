import { tourImages } from "@/data/tourImages";
import { features } from "@/config/features";
import type {
  AdminBooking,
  AdminEnquiry,
  AdminHotel,
  AdminNavGroup,
  AdminPayment,
  AdminReview,
  AdminStat,
  AdminTransfer,
  AdminUser,
  ActivityStat,
  ChartSeries,
  EnquiredPackage,
  EnquiryStat,
  HotelType,
  PaymentMethod,
  PaymentMethodSlice,
  PaymentSummaryData,
  PerformanceRow,
  PlatformRole,
  RatedPackage,
  RefundItem,
  RefundReason,
  RoleCount,
  RouteStat,
  SeriesPoint,
  StatusSlice,
  TransferPackageStat,
  TransferType,
} from "@/types/admin";

/** Sidebar navigation — one entry per admin module. */
const allAdminNav: AdminNavGroup[] = [
  {
    title: null,
    items: [{ label: "Dashboard", href: "/admin", icon: "LayoutDashboard" }],
  },
  {
    title: "Catalogue",
    items: [
      { label: "Destinations", href: "/admin/destinations", icon: "Globe" },
      { label: "Trips", href: "/admin/trips", icon: "Package" },
      { label: "Hotels", href: "/admin/hotels", icon: "BedDouble" },
      { label: "Transfers", href: "/admin/transfers", icon: "Car" },
    ],
  },
  {
    title: "Bookings & Sales",
    items: [
      {
        label: "Bookings",
        href: "/admin/bookings",
        icon: "Calendar",
        badgeKey: "pendingBookings",
      },
      { label: "Payments", href: "/admin/payments", icon: "CreditCard" },
      {
        label: "Enquiries",
        href: "/admin/enquiries",
        icon: "MessageSquare",
        badgeKey: "newEnquiries",
      },
    ],
  },
  {
    title: "Customers & Content",
    items: [
      { label: "Reviews", href: "/admin/reviews", icon: "Star" },
      { label: "Users", href: "/admin/users", icon: "Users" },
      { label: "Site content", href: "/admin/content", icon: "Settings" },
    ],
  },
];

export const adminNav: AdminNavGroup[] = allAdminNav
  .map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.href === "/admin/hotels") return features.hotels;
      if (item.href === "/admin/transfers") return features.transfers;
      return true;
    }),
  }))
  .filter((group) => group.items.length > 0);

export const adminStats: AdminStat[] = [
  {
    id: "bookings",
    label: "Total Bookings",
    value: "1,248",
    change: "18.6%",
    direction: "up",
    icon: "Package",
    tone: "green",
    spark: [820, 900, 860, 980, 1040, 1120, 1248],
  },
  {
    id: "revenue",
    label: "Total Revenue",
    value: "\u20b924,58,320",
    change: "22.4%",
    direction: "up",
    icon: "CircleDollarSign",
    tone: "blue",
    spark: [16, 18, 17, 19, 21, 22, 24.6],
  },
  {
    id: "users",
    label: "Total Users",
    value: "8,652",
    change: "12.5%",
    direction: "up",
    icon: "Users",
    tone: "purple",
    spark: [7.1, 7.4, 7.6, 7.9, 8.2, 8.4, 8.65],
  },
  {
    id: "enquiries",
    label: "Total Enquiries",
    value: "532",
    change: "8.3%",
    direction: "up",
    icon: "MessageSquare",
    tone: "orange",
    spark: [430, 455, 470, 489, 501, 516, 532],
  },
];

export const bookingRevenueSeries: SeriesPoint[] = [
  { label: "12 May", bookings: 620, revenue: 22000 },
  { label: "13 May", bookings: 780, revenue: 28500 },
  { label: "14 May", bookings: 700, revenue: 26000 },
  { label: "15 May", bookings: 980, revenue: 41000 },
  { label: "16 May", bookings: 1120, revenue: 47500 },
  { label: "17 May", bookings: 1040, revenue: 43000 },
  { label: "18 May", bookings: 1248, revenue: 52000 },
];

export const bookingStatusSlices: StatusSlice[] = [
  { label: "Confirmed", value: 820, color: "#22c55e" },
  { label: "Pending", value: 210, color: "#f59e0b" },
  { label: "Cancelled", value: 128, color: "#ef4444" },
  { label: "Refunded", value: 90, color: "#94a3b8" },
];

export const topDestinations: PerformanceRow[] = [
  { name: "Europe", bookings: 324, revenue: "\u20b96,45,000", flag: "eu" },
  { name: "Dubai & UAE", bookings: 278, revenue: "\u20b95,62,000", flag: "ae" },
  { name: "Thailand", bookings: 196, revenue: "\u20b93,85,000", flag: "th" },
  { name: "Singapore", bookings: 154, revenue: "\u20b92,95,000", flag: "sg" },
  { name: "Maldives", bookings: 102, revenue: "\u20b91,76,000", flag: "mv" },
];

export const topSellingPackages: PerformanceRow[] = [
  {
    name: "Europe Grand Tour",
    bookings: 142,
    revenue: "\u20b92,84,000",
    image: tourImages.alpineVillage,
  },
  {
    name: "Dubai Luxury Experience",
    bookings: 118,
    revenue: "\u20b92,36,000",
    image: tourImages.dubaiSkyline,
  },
  {
    name: "Andaman Escape",
    bookings: 96,
    revenue: "\u20b91,44,000",
    image: tourImages.mistyLake,
  },
  {
    name: "Kerala Backwaters",
    bookings: 88,
    revenue: "\u20b91,23,000",
    image: tourImages.monasteryLake,
  },
  {
    name: "Goa Beach Holiday",
    bookings: 76,
    revenue: "\u20b991,000",
    image: tourImages.santoriniCliff,
  },
];

export const recentBookings: AdminBooking[] = [
  {
    id: "#BK-94562",
    title: "Europe Grand Tour",
    date: "15 May, 2025",
    status: "Confirmed",
    amount: "\u20b91,25,000",
    image: tourImages.santoriniDomes,
  },
  {
    id: "#BK-94561",
    title: "Dubai Luxury Experience",
    date: "15 May, 2025",
    status: "Pending",
    amount: "\u20b985,000",
    image: tourImages.dubaiSkyline,
  },
  {
    id: "#BK-94560",
    title: "Goa Beach Holiday",
    date: "14 May, 2025",
    status: "Confirmed",
    amount: "\u20b922,500",
    image: tourImages.mistyLake,
  },
  {
    id: "#BK-94559",
    title: "Singapore Explorer",
    date: "14 May, 2025",
    status: "Cancelled",
    amount: "\u20b965,000",
    image: tourImages.alpineVillage,
  },
  {
    id: "#BK-94558",
    title: "Kerala Backwaters",
    date: "13 May, 2025",
    status: "Confirmed",
    amount: "\u20b918,500",
    image: tourImages.monasteryLake,
  },
];

export const enquiryStats: EnquiryStat[] = [
  {
    id: "new",
    label: "New Enquiries",
    count: 212,
    change: "15.3%",
    direction: "up",
    icon: "FileText",
    tone: "blue",
  },
  {
    id: "progress",
    label: "In Progress",
    count: 189,
    change: "9.2%",
    direction: "up",
    icon: "Clock",
    tone: "orange",
  },
  {
    id: "resolved",
    label: "Resolved",
    count: 98,
    change: "12.1%",
    direction: "up",
    icon: "Check",
    tone: "green",
  },
  {
    id: "closed",
    label: "Closed",
    count: 33,
    change: "5.6%",
    direction: "down",
    icon: "Calendar",
    tone: "purple",
  },
];

export const hotelTypes: HotelType[] = [
  "Luxury",
  "Premium",
  "Mid-range",
  "Budget",
];

export const adminHotels: AdminHotel[] = [
  {
    id: "HTL-94562",
    name: "Taj Exotica Resort & Spa",
    location: "Goa, India",
    city: "Goa",
    type: "Luxury",
    rating: 4.8,
    reviews: 124,
    price: "\u20b918,500",
    priceValue: 18500,
    status: "Active",
    image: tourImages.santoriniDomes,
  },
  {
    id: "HTL-94561",
    name: "The Khyber Himalayan Resort",
    location: "Gulmarg, India",
    city: "Gulmarg",
    type: "Premium",
    rating: 4.7,
    reviews: 98,
    price: "\u20b915,200",
    priceValue: 15200,
    status: "Active",
    image: tourImages.mountainLake,
  },
  {
    id: "HTL-94560",
    name: "Hotel Radisson Blu",
    location: "New Delhi, India",
    city: "New Delhi",
    type: "Mid-range",
    rating: 4.5,
    reviews: 206,
    price: "\u20b98,900",
    priceValue: 8900,
    status: "Active",
    image: tourImages.dubaiSkyline,
  },
  {
    id: "HTL-94559",
    name: "Hotel Sea View Residency",
    location: "Puri, India",
    city: "Puri",
    type: "Budget",
    rating: 4.3,
    reviews: 76,
    price: "\u20b95,200",
    priceValue: 5200,
    status: "Active",
    image: tourImages.mistyLake,
  },
  {
    id: "HTL-94558",
    name: "The Fern Residency",
    location: "Jodhpur, India",
    city: "Jodhpur",
    type: "Mid-range",
    rating: 4.2,
    reviews: 64,
    price: "\u20b96,800",
    priceValue: 6800,
    status: "Pending",
    image: tourImages.santoriniCliff,
  },
  {
    id: "HTL-94557",
    name: "Aila Fort Bishangarh",
    location: "Jaipur, India",
    city: "Jaipur",
    type: "Luxury",
    rating: 4.9,
    reviews: 132,
    price: "\u20b922,000",
    priceValue: 22000,
    status: "Active",
    image: tourImages.alpineVillage,
  },
  {
    id: "HTL-94556",
    name: "The Leela Palace",
    location: "New Delhi, India",
    city: "New Delhi",
    type: "Luxury",
    rating: 4.8,
    reviews: 188,
    price: "\u20b921,500",
    priceValue: 21500,
    status: "Active",
    image: tourImages.monasteryLake,
  },
  {
    id: "HTL-94555",
    name: "Novotel Mumbai Juhu Beach",
    location: "Mumbai, India",
    city: "Mumbai",
    type: "Premium",
    rating: 4.4,
    reviews: 142,
    price: "\u20b99,200",
    priceValue: 9200,
    status: "Active",
    image: tourImages.dubaiSkyline,
  },
  {
    id: "HTL-94554",
    name: "Hotel Hill View",
    location: "Shimla, India",
    city: "Shimla",
    type: "Budget",
    rating: 4.0,
    reviews: 58,
    price: "\u20b93,400",
    priceValue: 3400,
    status: "Inactive",
    image: tourImages.mountainLake,
  },
  {
    id: "HTL-94553",
    name: "Vivanta Coral Reef",
    location: "Havelock, India",
    city: "Havelock",
    type: "Luxury",
    rating: 4.6,
    reviews: 91,
    price: "\u20b912,800",
    priceValue: 12800,
    status: "Pending",
    image: tourImages.santoriniDomes,
  },
];

export const transferTypes: TransferType[] = [
  "Airport Transfer",
  "Hotel Transfer",
  "Local Transfer",
];

/** KPI cards for the Transfers page. */
export const transferStats: AdminStat[] = [
  {
    id: "total",
    label: "Total Transfers",
    value: "532",
    change: "8.3%",
    direction: "up",
    icon: "Car",
    tone: "green",
    spark: [430, 455, 470, 489, 501, 516, 532],
  },
  {
    id: "completed",
    label: "Completed",
    value: "498",
    change: "10.2%",
    direction: "up",
    icon: "Check",
    tone: "green",
    spark: [400, 418, 434, 452, 468, 484, 498],
  },
  {
    id: "pending",
    label: "Pending",
    value: "18",
    change: "2.7%",
    direction: "down",
    icon: "Clock",
    tone: "orange",
    spark: [24, 23, 22, 21, 20, 19, 18],
  },
  {
    id: "cancelled",
    label: "Cancelled",
    value: "16",
    change: "5.9%",
    direction: "down",
    icon: "X",
    tone: "red",
    spark: [22, 21, 20, 19, 18, 17, 16],
  },
  {
    id: "revenue",
    label: "Total Revenue",
    value: "\u20b93,24,620",
    change: "11.6%",
    direction: "up",
    icon: "CircleDollarSign",
    tone: "purple",
    spark: [240, 258, 272, 288, 300, 312, 324],
  },
];

export const adminTransfers: AdminTransfer[] = [
  {
    id: "#TR-94562",
    image: tourImages.dubaiSkyline,
    customerName: "Rohan Mehta",
    customerEmail: "rohan@gmail.com",
    route: "Indira Gandhi Intl Airport \u2192 Hotel Radisson Blu",
    type: "Airport Transfer",
    dateTime: "15 May, 2025 10:30 AM",
    status: "Completed",
  },
  {
    id: "#TR-94561",
    image: tourImages.alpineVillage,
    customerName: "Priya Sharma",
    customerEmail: "priya@outlook.com",
    route: "Hotel Radisson Blu \u2192 IGI Airport",
    type: "Airport Transfer",
    dateTime: "15 May, 2025 06:45 AM",
    status: "Completed",
  },
  {
    id: "#TR-94560",
    image: tourImages.mistyLake,
    customerName: "Amit Verma",
    customerEmail: "amit@gmail.com",
    route: "New Delhi Railway Stn \u2192 Hotel Sea View",
    type: "Hotel Transfer",
    dateTime: "14 May, 2025 02:15 AM",
    status: "Pending",
  },
  {
    id: "#TR-94559",
    image: tourImages.santoriniCliff,
    customerName: "Neha Kapoor",
    customerEmail: "neha@icloud.com",
    route: "Hotel Taj \u2192 Agra Fort",
    type: "Local Transfer",
    dateTime: "14 May, 2025 09:00 AM",
    status: "Completed",
  },
  {
    id: "#TR-94558",
    image: tourImages.monasteryLake,
    customerName: "Siddharth Jain",
    customerEmail: "siddharth@gmail.com",
    route: "IGI Airport \u2192 Gurgaon",
    type: "Airport Transfer",
    dateTime: "13 May, 2025 07:20 PM",
    status: "Cancelled",
  },
  {
    id: "#TR-94557",
    image: tourImages.mountainLake,
    customerName: "Ananya Singh",
    customerEmail: "ananya@yahoo.com",
    route: "Hotel The LaLit \u2192 Delhi Cantt",
    type: "Local Transfer",
    dateTime: "13 May, 2025 11:30 AM",
    status: "Completed",
  },
  {
    id: "#TR-94556",
    image: tourImages.baliTemple,
    customerName: "Karan Malhotra",
    customerEmail: "karan@live.com",
    route: "Agra Fort \u2192 Hotel Radisson Blu",
    type: "Local Transfer",
    dateTime: "12 May, 2025 04:10 PM",
    status: "Pending",
  },
  {
    id: "#TR-94555",
    image: tourImages.santoriniDomes,
    customerName: "Simran Kaur",
    customerEmail: "simran@rediff.com",
    route: "IGI Airport \u2192 Hotel Leela",
    type: "Airport Transfer",
    dateTime: "12 May, 2025 08:50 AM",
    status: "Completed",
  },
];

export const transferSeries: { labels: string[]; series: ChartSeries[] } = {
  labels: ["12 May", "13 May", "14 May", "15 May", "16 May", "17 May", "18 May"],
  series: [
    {
      label: "Completed",
      color: "#22c55e",
      values: [68, 74, 71, 80, 86, 90, 96],
    },
    {
      label: "Pending",
      color: "#f59e0b",
      values: [9, 8, 8, 7, 6, 6, 5],
    },
    {
      label: "Cancelled",
      color: "#ef4444",
      values: [6, 5, 5, 4, 4, 3, 3],
    },
  ],
};

export const transferTypeSlices: StatusSlice[] = [
  { label: "Airport Transfer", value: 232, color: "#3b82f6" },
  { label: "Hotel Transfer", value: 148, color: "#8b5cf6" },
  { label: "Local Transfer", value: 97, color: "#14b8a6" },
  { label: "Other", value: 55, color: "#94a3b8" },
];

export const popularRoutes: RouteStat[] = [
  {
    route: "Delhi Airport \u2194 Hotel",
    icon: "Plane",
    transfers: 186,
    revenue: "\u20b91,24,800",
    change: "12.4%",
    direction: "up",
  },
  {
    route: "Delhi \u2194 Agra",
    icon: "Car",
    transfers: 98,
    revenue: "\u20b976,200",
    change: "8.7%",
    direction: "up",
  },
  {
    route: "Delhi \u2194 Jaipur",
    icon: "Car",
    transfers: 64,
    revenue: "\u20b952,600",
    change: "6.1%",
    direction: "up",
  },
  {
    route: "Delhi \u2194 Gurgaon",
    icon: "Car",
    transfers: 48,
    revenue: "\u20b938,400",
    change: "5.3%",
    direction: "up",
  },
  {
    route: "Delhi \u2194 Manali",
    icon: "Car",
    transfers: 36,
    revenue: "\u20b929,800",
    change: "4.2%",
    direction: "up",
  },
];

export const topTransferPackages: TransferPackageStat[] = [
  {
    name: "Airport Pickup & Drop",
    image: tourImages.dubaiSkyline,
    transfers: 142,
    revenue: "\u20b998,400",
    status: "Active",
  },
  {
    name: "Delhi City Tour (Car)",
    image: tourImages.alpineVillage,
    transfers: 118,
    revenue: "\u20b976,200",
    status: "Active",
  },
  {
    name: "Golden Triangle Transfer",
    image: tourImages.santoriniDomes,
    transfers: 96,
    revenue: "\u20b964,800",
    status: "Active",
  },
  {
    name: "Goa Airport Transfer",
    image: tourImages.mistyLake,
    transfers: 76,
    revenue: "\u20b952,200",
    status: "Active",
  },
  {
    name: "Shimla Transfer",
    image: tourImages.monasteryLake,
    transfers: 54,
    revenue: "\u20b938,600",
    status: "Active",
  },
];

export const paymentMethods: PaymentMethod[] = [
  "UPI",
  "Cards",
  "Net Banking",
  "Wallet",
];

/** KPI cards for the Payments page. */
export const paymentStats: AdminStat[] = [
  {
    id: "revenue",
    label: "Total Revenue",
    value: "\u20b924,58,320",
    change: "22.4%",
    direction: "up",
    icon: "CircleDollarSign",
    tone: "blue",
    spark: [16, 18, 19, 21, 22, 23.5, 24.6],
  },
  {
    id: "completed",
    label: "Completed Payments",
    value: "1,124",
    change: "18.6%",
    direction: "up",
    icon: "Check",
    tone: "green",
    spark: [880, 930, 970, 1010, 1050, 1090, 1124],
  },
  {
    id: "pending",
    label: "Pending Payments",
    value: "86",
    change: "5.3%",
    direction: "down",
    icon: "Clock",
    tone: "orange",
    spark: [102, 100, 97, 94, 91, 88, 86],
  },
  {
    id: "refunds",
    label: "Refunds",
    value: "32",
    change: "12.6%",
    direction: "down",
    icon: "ArrowLeftRight",
    tone: "purple",
    spark: [44, 42, 40, 38, 36, 34, 32],
  },
  {
    id: "failed",
    label: "Failed Payments",
    value: "18",
    change: "2.7%",
    direction: "up",
    icon: "X",
    tone: "red",
    spark: [12, 13, 14, 15, 16, 17, 18],
  },
];

export const adminPayments: AdminPayment[] = [
  {
    id: "TXN-782645",
    bookingId: "#BK-94562",
    userName: "Rohan Mehta",
    userPhone: "+91 98765 43210",
    amount: "\u20b912,500",
    method: "UPI",
    status: "Completed",
    dateTime: "18 May, 2025 10:22 AM",
  },
  {
    id: "TXN-782644",
    bookingId: "#BK-94561",
    userName: "Priya Sharma",
    userPhone: "+91 87654 32109",
    amount: "\u20b98,500",
    method: "Cards",
    status: "Completed",
    dateTime: "18 May, 2025 09:15 AM",
  },
  {
    id: "TXN-782643",
    bookingId: "#BK-94560",
    userName: "Amit Verma",
    userPhone: "+91 91234 56789",
    amount: "\u20b922,500",
    method: "Net Banking",
    status: "Pending",
    dateTime: "18 May, 2025 08:47 AM",
  },
  {
    id: "TXN-782642",
    bookingId: "#BK-94559",
    userName: "Neha Kapoor",
    userPhone: "+91 99887 66554",
    amount: "\u20b965,000",
    method: "Cards",
    status: "Completed",
    dateTime: "17 May, 2025 06:22 PM",
  },
  {
    id: "TXN-782641",
    bookingId: "#BK-94558",
    userName: "Siddharth Jain",
    userPhone: "+91 90123 45678",
    amount: "\u20b918,500",
    method: "UPI",
    status: "Completed",
    dateTime: "17 May, 2025 02:10 PM",
  },
  {
    id: "TXN-782640",
    bookingId: "#BK-94557",
    userName: "Ananya Rao",
    userPhone: "+91 93456 78901",
    amount: "\u20b91,48,000",
    method: "Net Banking",
    status: "Refunded",
    dateTime: "17 May, 2025 11:05 AM",
  },
  {
    id: "TXN-782639",
    bookingId: "#BK-94556",
    userName: "Karan Malhotra",
    userPhone: "+91 96543 21098",
    amount: "\u20b992,000",
    method: "Wallet",
    status: "Pending",
    dateTime: "16 May, 2025 07:40 PM",
  },
  {
    id: "TXN-782638",
    bookingId: "#BK-94555",
    userName: "Meera Iyer",
    userPhone: "+91 92345 67890",
    amount: "\u20b934,000",
    method: "UPI",
    status: "Completed",
    dateTime: "16 May, 2025 04:15 PM",
  },
  {
    id: "TXN-782637",
    bookingId: "#BK-94554",
    userName: "Arjun Nair",
    userPhone: "+91 98712 34567",
    amount: "\u20b91,75,000",
    method: "Cards",
    status: "Failed",
    dateTime: "16 May, 2025 12:30 PM",
  },
  {
    id: "TXN-782636",
    bookingId: "#BK-94553",
    userName: "Divya Sharma",
    userPhone: "+91 99876 54321",
    amount: "\u20b958,000",
    method: "Net Banking",
    status: "Completed",
    dateTime: "15 May, 2025 09:50 AM",
  },
];

export const revenueSeries: { labels: string[]; series: ChartSeries[] } = {
  labels: ["12 May", "13 May", "14 May", "15 May", "16 May", "17 May", "18 May"],
  series: [
    {
      label: "Completed",
      color: "#22c55e",
      values: [42000, 48000, 45000, 56000, 62000, 68000, 74000],
    },
    {
      label: "Pending",
      color: "#f59e0b",
      values: [12000, 11000, 13000, 10000, 9000, 8000, 7000],
    },
    {
      label: "Refunded",
      color: "#ef4444",
      values: [4000, 3500, 4200, 3000, 2800, 2500, 2000],
    },
  ],
};

export const paymentMethodSlices: PaymentMethodSlice[] = [
  { label: "UPI", percent: 42.6, amount: "\u20b910,46,210", color: "#22c55e" },
  { label: "Cards", percent: 28.7, amount: "\u20b97,04,320", color: "#3b82f6" },
  {
    label: "Net Banking",
    percent: 18.4,
    amount: "\u20b94,51,860",
    color: "#8b5cf6",
  },
  {
    label: "Wallets",
    percent: 7.3,
    amount: "\u20b91,79,540",
    color: "#f59e0b",
  },
  { label: "Others", percent: 2.9, amount: "\u20b971,390", color: "#94a3b8" },
];

export const paymentSummary: PaymentSummaryData = {
  totalCollected: "\u20b924,58,320",
  change: "22.4%",
  direction: "up",
  breakdown: [
    { label: "This Week", value: "\u20b94,32,850" },
    { label: "Last Week", value: "\u20b93,54,230" },
    { label: "Last Month", value: "\u20b918,76,540" },
  ],
};

export const recentRefunds: RefundItem[] = [
  {
    id: "#BK-94558",
    date: "15 May, 2025",
    method: "Bank Transfer",
    amount: "\u20b918,500",
  },
  {
    id: "#BK-94549",
    date: "13 May, 2025",
    method: "UPI",
    amount: "\u20b98,200",
  },
  {
    id: "#BK-94532",
    date: "10 May, 2025",
    method: "Card",
    amount: "\u20b912,600",
  },
];

export const refundReasons: RefundReason[] = [
  { label: "Change in Plan", percent: 43.8, color: "#22c55e" },
  { label: "Weather Issues", percent: 21.9, color: "#f59e0b" },
  { label: "Medical Emergency", percent: 15.6, color: "#ef4444" },
  { label: "Other", percent: 18.7, color: "#94a3b8" },
];

/** KPI cards for the Reviews & Enquiries page. */
export const reviewStats: AdminStat[] = [
  {
    id: "total",
    label: "Total Reviews",
    value: "1,248",
    change: "18.6%",
    direction: "up",
    icon: "Star",
    tone: "green",
    spark: [820, 900, 960, 1040, 1120, 1180, 1248],
  },
  {
    id: "positive",
    label: "Positive Reviews",
    value: "1,036",
    change: "22.4%",
    direction: "up",
    icon: "ThumbsUp",
    tone: "green",
    spark: [700, 760, 820, 880, 930, 990, 1036],
  },
  {
    id: "enquiries",
    label: "Total Enquiries",
    value: "532",
    change: "8.3%",
    direction: "up",
    icon: "MessageSquare",
    tone: "blue",
    spark: [430, 455, 470, 489, 501, 516, 532],
  },
  {
    id: "pending",
    label: "Pending Enquiries",
    value: "210",
    change: "16.8%",
    direction: "down",
    icon: "Clock",
    tone: "orange",
    spark: [260, 252, 244, 236, 228, 219, 210],
  },
];

export const reviewSeries: { labels: string[]; series: ChartSeries[] } = {
  labels: ["12 May", "13 May", "14 May", "15 May", "16 May", "17 May", "18 May"],
  series: [
    {
      label: "Positive",
      color: "#22c55e",
      values: [140, 155, 150, 170, 185, 180, 190],
    },
    {
      label: "Neutral",
      color: "#3b82f6",
      values: [45, 48, 44, 50, 52, 49, 47],
    },
    {
      label: "Negative",
      color: "#ef4444",
      values: [28, 26, 30, 24, 22, 25, 21],
    },
  ],
};

export const enquiryTypeSlices: StatusSlice[] = [
  { label: "Booking Related", value: 260, color: "#22c55e" },
  { label: "General Inquiry", value: 156, color: "#3b82f6" },
  { label: "Support", value: 74, color: "#8b5cf6" },
  { label: "Others", value: 42, color: "#94a3b8" },
];

export const recentReviews: AdminReview[] = [
  {
    customer: "Rohan Sharma",
    packageName: "Europe Grand Tour",
    rating: 5,
    text: "Amazing experience! Everything was well organized.",
    date: "15 May, 2025",
    sentiment: "Positive",
  },
  {
    customer: "Priya Verma",
    packageName: "Dubai Luxury Experience",
    rating: 5,
    text: "Great service and friendly staff. Highly recommended!",
    date: "14 May, 2025",
    sentiment: "Positive",
  },
  {
    customer: "Amit Kumar",
    packageName: "Goa Beach Holiday",
    rating: 4,
    text: "Good overall, but hotel could be better.",
    date: "14 May, 2025",
    sentiment: "Neutral",
  },
  {
    customer: "Sneha Patel",
    packageName: "Singapore Explorer",
    rating: 5,
    text: "One of the best trips of my life! Loved every moment.",
    date: "13 May, 2025",
    sentiment: "Positive",
  },
  {
    customer: "Vikram Singh",
    packageName: "Kerala Backwaters",
    rating: 4,
    text: "Nice experience, will plan again with Global Connect.",
    date: "12 May, 2025",
    sentiment: "Neutral",
  },
  {
    customer: "Neha Gupta",
    packageName: "Dubai Luxury Experience",
    rating: 5,
    text: "Superb! Great support and smooth booking process.",
    date: "11 May, 2025",
    sentiment: "Positive",
  },
];

export const recentEnquiries: AdminEnquiry[] = [
  {
    customer: "Ritika Verma",
    interestedIn: "Europe Grand Tour",
    status: "New",
    date: "18 May, 2025",
  },
  {
    customer: "Sahil Khan",
    interestedIn: "Dubai Luxury Experience",
    status: "In Progress",
    date: "17 May, 2025",
  },
  {
    customer: "Poornima Nair",
    interestedIn: "Thailand Escape",
    status: "Resolved",
    date: "16 May, 2025",
  },
  {
    customer: "Aman Gupta",
    interestedIn: "Goa Beach Holiday",
    status: "Pending",
    date: "15 May, 2025",
  },
  {
    customer: "Kavya Reddy",
    interestedIn: "Kerala Backwaters",
    status: "In Progress",
    date: "14 May, 2025",
  },
  {
    customer: "Arjun Mehta",
    interestedIn: "Singapore Explorer",
    status: "New",
    date: "13 May, 2025",
  },
];

export const topRatedPackages: RatedPackage[] = [
  { name: "Europe Grand Tour", reviews: 142, rating: 4.8 },
  { name: "Dubai Luxury Experience", reviews: 118, rating: 4.6 },
  { name: "Andaman Escape", reviews: 96, rating: 4.4 },
  { name: "Kerala Backwaters", reviews: 88, rating: 4.2 },
  { name: "Goa Beach Holiday", reviews: 76, rating: 4.1 },
];

export const topEnquiredPackages: EnquiredPackage[] = [
  { name: "Europe Grand Tour", enquiries: 142, conversion: "12.4%" },
  { name: "Dubai Luxury Experience", enquiries: 118, conversion: "10.8%" },
  { name: "Thailand Escape", enquiries: 96, conversion: "9.6%" },
  { name: "Kerala Backwaters", enquiries: 88, conversion: "8.9%" },
  { name: "Goa Beach Holiday", enquiries: 76, conversion: "7.2%" },
];

export const platformRoles: PlatformRole[] = ["Customer", "Agent", "Manager"];

/** KPI cards for the Users page. */
export const userStats: AdminStat[] = [
  {
    id: "total",
    label: "Total Users",
    value: "8,652",
    change: "12.5%",
    direction: "up",
    icon: "UsersRound",
    tone: "green",
    spark: [7100, 7400, 7600, 7900, 8200, 8400, 8652],
  },
  {
    id: "new",
    label: "New Users",
    value: "1,248",
    change: "18.6%",
    direction: "up",
    icon: "UserPlus",
    tone: "blue",
    spark: [820, 900, 960, 1040, 1120, 1180, 1248],
  },
  {
    id: "active",
    label: "Active Users",
    value: "7,892",
    change: "10.3%",
    direction: "up",
    icon: "Check",
    tone: "purple",
    spark: [6500, 6800, 7000, 7250, 7480, 7700, 7892],
  },
  {
    id: "inactive",
    label: "Inactive Users",
    value: "760",
    change: "2.4%",
    direction: "down",
    icon: "X",
    tone: "red",
    spark: [880, 860, 835, 815, 795, 775, 760],
  },
];

export const adminUsers: AdminUser[] = [
  {
    id: "USR-1001",
    name: "Rohan Sharma",
    email: "rohan@example.com",
    role: "Customer",
    status: "Active",
    joinedOn: "18 May, 2025",
  },
  {
    id: "USR-1002",
    name: "Priya Verma",
    email: "priya@example.com",
    role: "Agent",
    status: "Active",
    joinedOn: "17 May, 2025",
  },
  {
    id: "USR-1003",
    name: "Amit Kumar",
    email: "amit@example.com",
    role: "Manager",
    status: "Active",
    joinedOn: "16 May, 2025",
  },
  {
    id: "USR-1004",
    name: "Sneha Patel",
    email: "sneha@example.com",
    role: "Customer",
    status: "Active",
    joinedOn: "16 May, 2025",
  },
  {
    id: "USR-1005",
    name: "Vikram Singh",
    email: "vikram@example.com",
    role: "Agent",
    status: "Pending",
    joinedOn: "15 May, 2025",
  },
  {
    id: "USR-1006",
    name: "Neha Gupta",
    email: "neha@example.com",
    role: "Customer",
    status: "Active",
    joinedOn: "14 May, 2025",
  },
  {
    id: "USR-1007",
    name: "Karan Mehta",
    email: "karan@example.com",
    role: "Manager",
    status: "Active",
    joinedOn: "13 May, 2025",
  },
  {
    id: "USR-1008",
    name: "Anjali Rao",
    email: "anjali@example.com",
    role: "Customer",
    status: "Inactive",
    joinedOn: "12 May, 2025",
  },
];

export const userSeries: { labels: string[]; series: ChartSeries[] } = {
  labels: ["12 May", "13 May", "14 May", "15 May", "16 May", "17 May", "18 May"],
  series: [
    {
      label: "Total Users",
      color: "#22c55e",
      values: [7100, 7400, 7620, 7900, 8180, 8400, 8652],
    },
    {
      label: "New Users",
      color: "#3b82f6",
      values: [820, 900, 960, 1040, 1120, 1180, 1248],
    },
  ],
};

export const userRoleSlices: StatusSlice[] = [
  { label: "Admin", value: 12, color: "#f59e0b" },
  { label: "Manager", value: 86, color: "#8b5cf6" },
  { label: "Agent", value: 1248, color: "#3b82f6" },
  { label: "Customer", value: 6892, color: "#22c55e" },
  { label: "Others", value: 414, color: "#94a3b8" },
];

export const userActivity: ActivityStat[] = [
  {
    id: "logins",
    label: "Logins",
    value: "5,842",
    change: "16.8%",
    direction: "up",
  },
  {
    id: "bookings",
    label: "Bookings Made",
    value: "2,346",
    change: "12.4%",
    direction: "up",
  },
  {
    id: "profiles",
    label: "Profile Updates",
    value: "892",
    change: "9.7%",
    direction: "up",
  },
  {
    id: "tickets",
    label: "Support Tickets",
    value: "124",
    change: "4.3%",
    direction: "down",
  },
];

export const topRoles: RoleCount[] = [
  { role: "Customer", users: 6892, percentage: "79.6%" },
  { role: "Agent", users: 1248, percentage: "14.4%" },
  { role: "Manager", users: 86, percentage: "1.0%" },
  { role: "Admin", users: 12, percentage: "0.1%" },
  { role: "Others", users: 414, percentage: "4.8%" },
];

/** KPI cards for the Hotels page. */
export const hotelStats: AdminStat[] = [
  {
    id: "total",
    label: "Total Hotels",
    value: "842",
    change: "12.5%",
    direction: "up",
    icon: "BedDouble",
    tone: "green",
    spark: [690, 715, 736, 758, 782, 810, 842],
  },
  {
    id: "active",
    label: "Active Hotels",
    value: "768",
    change: "8.4%",
    direction: "up",
    icon: "Check",
    tone: "blue",
    spark: [690, 705, 718, 730, 742, 756, 768],
  },
  {
    id: "pending",
    label: "Pending Review",
    value: "42",
    change: "3.2%",
    direction: "up",
    trendTone: "orange",
    icon: "Clock",
    tone: "orange",
    spark: [58, 55, 52, 50, 47, 44, 42],
  },
  {
    id: "inactive",
    label: "Inactive Hotels",
    value: "32",
    change: "2.8%",
    direction: "down",
    icon: "X",
    tone: "red",
    spark: [40, 39, 38, 37, 35, 33, 32],
  },
];

export const hotelSeries: { labels: string[]; series: ChartSeries[] } = {
  labels: ["12 May", "13 May", "14 May", "15 May", "16 May", "17 May", "18 May"],
  series: [
    {
      label: "Active",
      color: "#22c55e",
      values: [690, 705, 718, 730, 742, 756, 768],
    },
    {
      label: "Pending",
      color: "#f59e0b",
      values: [58, 55, 52, 50, 47, 44, 42],
    },
    {
      label: "Inactive",
      color: "#ef4444",
      values: [40, 39, 38, 37, 35, 33, 32],
    },
  ],
};

export const hotelStatusSlices: StatusSlice[] = [
  { label: "Active", value: 768, color: "#22c55e" },
  { label: "Pending Review", value: 42, color: "#f59e0b" },
  { label: "Inactive", value: 32, color: "#ef4444" },
];
