import type { AdminNavGroup } from "@/types/admin";

/** Sidebar navigation — one entry per admin module. */
export const adminNav: AdminNavGroup[] = [
  {
    title: null,
    items: [{ label: "Dashboard", href: "/admin", icon: "LayoutDashboard" }],
  },
  {
    title: "Catalogue",
    items: [
      { label: "Destinations", href: "/admin/destinations", icon: "Globe" },
      { label: "Trips", href: "/admin/trips", icon: "Package" },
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
