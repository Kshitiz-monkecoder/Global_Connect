"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavLink } from "@/types/travel";

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-4 font-sans text-sm font-medium xl:flex 2xl:gap-5">
      {links.map((link) => {
        const active = isActivePath(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`relative whitespace-nowrap pb-1 transition-colors ${
              active
                ? "text-white after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-brand-gold"
                : "text-white/90 hover:text-brand-gold-light"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
