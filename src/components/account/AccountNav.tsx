"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { getIcon } from "@/lib/icons";

const UserRound = getIcon("UserRound");
const Calendar = getIcon("Calendar");
const Heart = getIcon("Heart");

const TABS = [
  { href: "/account", label: "Profile", Icon: UserRound },
  { href: "/account/bookings", label: "My bookings", Icon: Calendar },
  { href: "/account/wishlist", label: "Wishlist", Icon: Heart },
] as const;

export default function AccountNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Account sections"
      className="flex gap-2 overflow-x-auto rounded-2xl border border-line bg-white p-2 shadow-sm lg:flex-col lg:overflow-visible"
    >
      {TABS.map((tab) => {
        const active =
          tab.href === "/account"
            ? pathname === "/account"
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
              active
                ? "bg-tours-purple-soft text-tours-purple"
                : "text-ink hover:bg-cream"
            }`}
          >
            <tab.Icon size={16} aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
