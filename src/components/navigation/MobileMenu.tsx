"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavLink } from "@/types/travel";
import { getIcon } from "@/lib/icons";
import Button from "@/components/ui/Button";
import ActionButton from "@/components/feedback/ActionButton";
import CurrencySwitcher from "@/components/navigation/CurrencySwitcher";
import LanguageSwitcher from "@/components/navigation/LanguageSwitcher";
import { useLocaleContext } from "@/components/i18n/LocaleProvider";
import { isActivePath } from "@/components/navigation/NavLinks";
import UserAvatar from "@/components/auth/UserAvatar";
import RoleBadge from "@/components/auth/RoleBadge";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSignOut } from "@/lib/hooks/useSignOut";
import { messages } from "@/lib/messages";

const Menu = getIcon("Menu");
const X = getIcon("X");
const Phone = getIcon("Phone");

const accountLinkDefs = [
  { key: "profile", href: "/account" },
  { key: "myBookings", href: "/account/bookings" },
  { key: "wishlist", href: "/account/wishlist" },
] as const;

export default function MobileMenu({
  links,
  phone,
  showSwitcher = true,
}: {
  links: NavLink[];
  phone?: string;
  showSwitcher?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLocaleContext();
  const accountLinks = accountLinkDefs.map((link) => ({
    href: link.href,
    label: t.mobile[link.key],
  }));
  const { user, profile, role, loading } = useAuth();
  const { signOut, pending: signingOut } = useSignOut();
  const name =
    profile?.full_name ?? user?.user_metadata?.full_name ?? user?.email ?? "Account";
  const avatar = profile?.avatar_url ?? user?.user_metadata?.avatar_url ?? null;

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
              <span className="whitespace-nowrap font-sans text-lg font-bold text-white">
                MGR Global Connect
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

            {!loading && user && (
              <div className="mt-6 flex flex-col gap-1 border-t border-white/10 pt-4">
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
                  {t.mobile.myAccount}
                </p>
                {accountLinks.map((link) => {
                  const active = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-lg px-3 py-2.5 font-sans text-base font-medium ${
                        active
                          ? "bg-white/10 text-brand-gold-light"
                          : "text-white/90 hover:bg-white/10"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            )}

            <div className="mt-auto flex flex-col gap-4 border-t border-white/10 pt-6">
              {phone && (
                <a
                  href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
                  className="flex items-center gap-2 text-sm text-white/80"
                >
                  <Phone size={16} />
                  {phone}
                </a>
              )}

              {showSwitcher && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-white/50">
                    {t.mobile.currency}
                  </span>
                  <CurrencySwitcher onSelect={() => setOpen(false)} />
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-white/50">
                  {t.nav.language}
                </span>
                <LanguageSwitcher
                  variant="dark"
                  onSelect={() => setOpen(false)}
                />
              </div>

              {!loading && user && (
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={name}
                    email={user.email}
                    src={avatar}
                    size={40}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {name}
                    </p>
                    <span className="mt-0.5 inline-block">
                      <RoleBadge role={role} />
                    </span>
                  </div>
                </div>
              )}

              {!loading && !user && (
                <Button href="/login" variant="outline-light" className="w-full">
                  {t.mobile.logIn}
                </Button>
              )}

              {role === "admin" && (
                <Button href="/admin" variant="gold" className="w-full">
                  {t.mobile.adminDashboard}
                </Button>
              )}

              {user && (
                <ActionButton
                  type="button"
                  variant="outline-light"
                  className="w-full"
                  pending={signingOut}
                  pendingLabel={messages.auth.logoutLoading()}
                  onClick={() => {
                    setOpen(false);
                    void signOut();
                  }}
                >
                  {t.mobile.signOut}
                </ActionButton>
              )}

              <Button href="/plan-your-trip" variant="gold" className="w-full">
                {t.nav.planTrip}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
