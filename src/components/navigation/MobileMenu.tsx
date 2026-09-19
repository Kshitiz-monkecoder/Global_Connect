"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavLink } from "@/types/travel";
import { getIcon } from "@/lib/icons";
import Button from "@/components/ui/Button";
import { isActivePath } from "@/components/navigation/NavLinks";

const Menu = getIcon("Menu");
const X = getIcon("X");
const Phone = getIcon("Phone");

export default function MobileMenu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="xl:hidden">
      <button
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 text-white"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="flex-1 bg-black/50"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="flex h-full w-[82%] max-w-sm flex-col bg-brand-dark px-6 py-6">
            <div className="flex items-center justify-between">
              <span className="whitespace-nowrap font-sans text-xl font-bold text-white">
                Global Connect
              </span>
              <button
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 text-white"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="mt-8 flex flex-col gap-1">
              {links.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-lg px-3 py-3 font-sans text-lg font-medium ${
                      active
                        ? "bg-white/10 text-brand-gold-light"
                        : "text-white/90 hover:bg-white/10"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto flex flex-col gap-4 border-t border-white/10 pt-6">
              <a
                href="tel:+1234567890"
                className="flex items-center gap-2 text-sm text-white/80"
              >
                <Phone size={16} />
                +1 234 567 890
              </a>
              <Button href="/login" variant="outline-light" className="w-full">
                Log In
              </Button>
              <Button href="/plan-your-trip" variant="gold" className="w-full">
                Plan Your Trip
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
