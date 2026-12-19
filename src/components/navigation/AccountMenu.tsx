"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import ActionButton from "@/components/feedback/ActionButton";
import UserAvatar from "@/components/auth/UserAvatar";
import RoleBadge from "@/components/auth/RoleBadge";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSignOut } from "@/lib/hooks/useSignOut";
import { getFirstName } from "@/lib/auth/format";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const ChevronDown = getIcon("ChevronDown");
const LogOut = getIcon("LogOut");
const LayoutDashboard = getIcon("LayoutDashboard");
const UserRound = getIcon("UserRound");
const Calendar = getIcon("Calendar");
const Heart = getIcon("Heart");

export default function AccountMenu() {
  const { user, profile, role, loading } = useAuth();
  const { signOut, pending: signingOut } = useSignOut();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  // Avoid a "Log In" flash while the session is still being restored.
  if (loading) {
    return (
      <span
        aria-hidden="true"
        className="h-9 w-9 animate-pulse rounded-full bg-white/20"
      />
    );
  }

  if (!user) {
    return (
      <Button href="/login" variant="outline-light" size="sm">
        Log In
      </Button>
    );
  }

  const name =
    profile?.full_name ?? user.user_metadata?.full_name ?? user.email ?? "Account";
  const avatar = profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-white/25 py-1 pl-1 pr-2.5 text-white transition-colors hover:bg-white/10"
      >
        <UserAvatar name={name} email={user.email} src={avatar} size={30} />
        <span className="max-w-[7rem] truncate text-sm font-medium">
          {getFirstName(name) || "Account"}
        </span>
        <ChevronDown size={15} className="text-white/70" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-black/5"
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <UserAvatar name={name} email={user.email} src={avatar} size={42} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{name}</p>
              <p className="truncate text-xs text-body">{user.email}</p>
              <span className="mt-1 inline-block">
                <RoleBadge role={role} />
              </span>
            </div>
          </div>

          <div className="my-1 h-px bg-line" />

          <Link
            href="/account"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-cream"
          >
            <UserRound size={16} className="text-body" />
            Profile
          </Link>
          <Link
            href="/account/bookings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-cream"
          >
            <Calendar size={16} className="text-body" />
            My bookings
          </Link>
          <Link
            href="/account/wishlist"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-cream"
          >
            <Heart size={16} className="text-body" />
            Wishlist
          </Link>

          {role === "admin" && (
            <Link
              href="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-cream"
            >
              <LayoutDashboard size={16} className="text-body" />
              Admin dashboard
            </Link>
          )}

          <div className="my-1 h-px bg-line" />

          <ActionButton
            type="button"
            role="menuitem"
            variant="menu"
            size="menu"
            shape="rounded"
            pending={signingOut}
            pendingLabel={messages.auth.logoutLoading()}
            icon={<LogOut size={16} className="text-body" />}
            iconPosition="left"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
          >
            Sign out
          </ActionButton>
        </div>
      )}
    </div>
  );
}
