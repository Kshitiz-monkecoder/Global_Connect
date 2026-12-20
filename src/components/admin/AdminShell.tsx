"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import UserAvatar from "@/components/auth/UserAvatar";
import RoleBadge from "@/components/auth/RoleBadge";
import ActionButton from "@/components/feedback/ActionButton";
import { useToast } from "@/components/feedback/ToastProvider";
import AdminSearch from "@/components/admin/AdminSearch";
import { adminNav } from "@/config/admin-nav";
import { useSignOut } from "@/lib/hooks/useSignOut";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";
import { formatDate } from "@/lib/format";
import { useRealtimeTable } from "@/lib/realtime/useRealtime";
import type { AppRole } from "@/types/auth";
import type { AdminShellCounts } from "@/types/admin";

const Bell = getIcon("Bell");
const Mail = getIcon("Mail");
const ChevronDown = getIcon("ChevronDown");
const LogOut = getIcon("LogOut");
const Menu = getIcon("Menu");
const X = getIcon("X");

export interface AdminShellUser {
  fullName: string;
  email: string;
  avatarUrl: string | null;
  role: AppRole;
}

export default function AdminShell({
  user,
  counts: initialCounts,
  children,
}: {
  user: AdminShellUser;
  counts: AdminShellCounts;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { signOut, pending: signingOut } = useSignOut({
    redirectTo: "/login",
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [counts, setCounts] = useState(initialCounts);
  const [previousInitialCounts, setPreviousInitialCounts] =
    useState(initialCounts);
  const bellRef = useRef<HTMLDivElement>(null);
  const refreshTimer = useRef<number | null>(null);
  const lastLocalActionRef = useRef(0);

  if (previousInitialCounts !== initialCounts) {
    setPreviousInitialCounts(initialCounts);
    setCounts(initialCounts);
  }

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current !== null) {
      window.clearTimeout(refreshTimer.current);
    }
    refreshTimer.current = window.setTimeout(() => {
      refreshTimer.current = null;
      router.refresh();
    }, 400);
  }, [router]);

  useEffect(
    () => () => {
      if (refreshTimer.current !== null) {
        window.clearTimeout(refreshTimer.current);
        refreshTimer.current = null;
      }
    },
    []
  );

  useEffect(() => {
    const mark = () => {
      lastLocalActionRef.current = Date.now();
    };
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("button, a[href]")) mark();
    };
    document.addEventListener("submit", mark, true);
    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("submit", mark, true);
      document.removeEventListener("click", handleClick, true);
    };
  }, []);

  const isOwnAction = () => Date.now() - lastLocalActionRef.current < 1500;

  const bookingsState = useRealtimeTable<{
    id?: string;
    ref?: string;
    status?: string;
  }>({
    table: "bookings",
    events: ["INSERT", "UPDATE"],
    onEvent: (change) => {
      const row = change.new;
      if (change.eventType === "INSERT") {
        if (row.status === "PENDING") {
          setCounts((prev) => ({
            ...prev,
            pendingBookings: prev.pendingBookings + 1,
          }));
        }
        if (!isOwnAction() && row.ref) {
          toast.info(messages.realtime.newBooking(row.ref), {
            duration: 8000,
            action: row.id
              ? { label: "View", href: `/admin/bookings/${row.id}` }
              : undefined,
          });
        }
      }
      scheduleRefresh();
    },
  });

  const enquiriesState = useRealtimeTable<{ name?: string }>({
    table: "enquiries",
    events: ["INSERT"],
    onEvent: (change) => {
      setCounts((prev) => ({ ...prev, newEnquiries: prev.newEnquiries + 1 }));
      if (!isOwnAction()) {
        toast.info(messages.realtime.newEnquiry(change.new.name), {
          duration: 8000,
          action: { label: "View", href: "/admin/enquiries" },
        });
      }
      scheduleRefresh();
    },
  });

  const paymentsState = useRealtimeTable({
    table: "payments",
    events: ["INSERT"],
    onEvent: () => {
      if (!isOwnAction()) {
        toast.info(messages.realtime.newPayment(), {
          action: { label: "View", href: "/admin/payments" },
        });
      }
      scheduleRefresh();
    },
  });

  const reviewsState = useRealtimeTable({
    table: "reviews",
    events: ["INSERT"],
    onEvent: () => {
      if (!isOwnAction()) {
        toast.info(messages.realtime.newReview(), {
          action: { label: "View", href: "/admin/reviews" },
        });
      }
      scheduleRefresh();
    },
  });

  const connectionStates = [
    bookingsState.status,
    enquiriesState.status,
    paymentsState.status,
    reviewsState.status,
  ];
  const connection = connectionStates.every((state) => state === "live")
    ? "live"
    : connectionStates.every((state) => state === "offline")
      ? "offline"
      : "connecting";
  const connectionLabel =
    connection === "live"
      ? messages.realtime.live()
      : connection === "connecting"
        ? messages.realtime.connecting()
        : messages.realtime.offline();

  useEffect(() => {
    if (connection !== "offline") return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") scheduleRefresh();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [connection, scheduleRefresh]);

  const totalAlerts = counts.pendingBookings + counts.newEnquiries;
  const latestAlerts = [
    ...counts.latestPendingBookings,
    ...counts.latestNewEnquiries,
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  useEffect(() => {
    if (!notificationsOpen) return;
    const handlePointer = (event: MouseEvent) => {
      if (!bellRef.current?.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotificationsOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [notificationsOpen]);

  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(`${href}/`);

  const badgeFor = (badgeKey?: "pendingBookings" | "newEnquiries") => {
    if (badgeKey === "pendingBookings") return counts.pendingBookings;
    if (badgeKey === "newEnquiries") return counts.newEnquiries;
    return 0;
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-dark text-white">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <svg
          width="30"
          height="27"
          viewBox="0 0 34 30"
          fill="none"
          className="shrink-0"
          aria-hidden="true"
        >
          <path d="M17 0L34 30H24.5L17 16.5L9.5 30H0L17 0Z" fill="currentColor" />
          <path d="M17 9L26 26H21L17 18.5L13 26H8L17 9Z" fill="var(--color-brand-gold)" />
        </svg>
        <span className="flex flex-col leading-none">
          <span className="font-sans text-sm font-bold tracking-wide">
            MGR GLOBAL CONNECT
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/50">
            Travel Admin
          </span>
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {adminNav.map((group, groupIndex) => (
          <div key={group.title ?? `group-${groupIndex}`} className="mb-5">
            {group.title && (
              <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
                {group.title}
              </p>
            )}
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const Icon = getIcon(item.icon);
                const active = isActive(item.href);
                const badge = badgeFor(item.badgeKey);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-white/10 text-white"
                          : "text-white/70 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon
                        size={17}
                        className={active ? "text-brand-gold-light" : undefined}
                      />
                      <span className="flex-1">{item.label}</span>
                      {badge > 0 && (
                        <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                          {badge}
                        </span>
                      )}
                      {active && badge === 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-brand-gold" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-4 pt-2">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
          <UserAvatar
            name={user.fullName}
            email={user.email}
            src={user.avatarUrl}
            size={36}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {user.fullName}
            </p>
            <p className="truncate text-xs text-white/50">{user.email}</p>
            <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-gold-light">
              {user.role === "admin" ? "Admin" : "Client"}
            </span>
          </div>
        </div>

        <ActionButton
          type="button"
          variant="menu-dark"
          size="menu"
          shape="rounded"
          pending={signingOut}
          pendingLabel={messages.auth.logoutLoading()}
          icon={<LogOut size={16} />}
          iconPosition="left"
          onClick={() => void signOut()}
          className="mt-1"
        >
          Logout
        </ActionButton>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        {sidebar}
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="h-full w-72 max-w-[82%]">
            <div className="relative h-full">
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="absolute right-3 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10"
              >
                <X size={18} />
              </button>
              {sidebar}
            </div>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <AdminSearch />

            <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
              <span
                role="status"
                aria-live="polite"
                title={`Realtime: ${connectionLabel}`}
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
                  connection === "live"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : connection === "connecting"
                      ? "border-amber-200 bg-amber-50 text-amber-700"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    connection === "live"
                      ? "bg-emerald-500"
                      : connection === "connecting"
                        ? "animate-pulse bg-amber-500"
                        : "bg-slate-400"
                  }`}
                />
                {connectionLabel}
              </span>

              <div ref={bellRef} className="relative">
                <button
                  type="button"
                  aria-label={`Notifications${
                    totalAlerts > 0 ? ` (${totalAlerts} new)` : ""
                  }`}
                  aria-haspopup="menu"
                  aria-expanded={notificationsOpen}
                  onClick={() => setNotificationsOpen((value) => !value)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                >
                  <Bell size={18} />
                  {totalAlerts > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                      {totalAlerts > 99 ? "99+" : totalAlerts}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <p className="text-sm font-bold text-slate-900">
                        Notifications
                      </p>
                      <span className="text-xs text-slate-500">
                        {counts.pendingBookings} pending · {counts.newEnquiries}{" "}
                        new enquiries
                      </span>
                    </div>

                    <div className="max-h-72 overflow-y-auto p-1.5">
                      {latestAlerts.length === 0 ? (
                        <p className="px-3 py-5 text-center text-sm text-slate-500">
                          You&apos;re all caught up.
                        </p>
                      ) : (
                        latestAlerts.map((alert) => (
                          <Link
                            key={`${alert.kind}-${alert.id}`}
                            href={alert.href}
                            role="menuitem"
                            onClick={() => setNotificationsOpen(false)}
                            className="flex items-start gap-2.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50"
                          >
                            <span
                              className={`mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                alert.kind === "booking"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-blue-50 text-blue-700"
                              }`}
                            >
                              {alert.kind === "booking" ? "Booking" : "Enquiry"}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-slate-800">
                                {alert.title}
                              </span>
                              <span className="block truncate text-xs text-slate-500">
                                {alert.subtitle}
                              </span>
                            </span>
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {formatDate(alert.createdAt)}
                            </span>
                          </Link>
                        ))
                      )}
                    </div>

                    <div className="flex border-t border-slate-100 text-xs font-semibold">
                      <Link
                        href="/admin/bookings?status=PENDING"
                        onClick={() => setNotificationsOpen(false)}
                        className="flex-1 px-4 py-3 text-center text-slate-600 hover:bg-slate-50"
                      >
                        Pending bookings
                      </Link>
                      <Link
                        href="/admin/enquiries?status=NEW"
                        onClick={() => setNotificationsOpen(false)}
                        className="flex-1 border-l border-slate-100 px-4 py-3 text-center text-slate-600 hover:bg-slate-50"
                      >
                        New enquiries
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/admin/enquiries"
                aria-label={`Enquiries${counts.newEnquiries > 0 ? ` (${counts.newEnquiries} new)` : ""}`}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <Mail size={18} />
                {counts.newEnquiries > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {counts.newEnquiries > 99 ? "99+" : counts.newEnquiries}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((value) => !value)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2 transition-colors hover:bg-slate-50"
                >
                  <UserAvatar
                    name={user.fullName}
                    email={user.email}
                    src={user.avatarUrl}
                    size={32}
                  />
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-[9rem] truncate text-xs font-semibold text-slate-800">
                      {user.fullName}
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      {user.role === "admin" ? "Admin" : "Client"}
                    </span>
                  </span>
                  <ChevronDown size={14} className="text-slate-400" />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl"
                  >
                    <div className="flex items-center gap-3 px-3 py-2.5">
                      <UserAvatar
                        name={user.fullName}
                        email={user.email}
                        src={user.avatarUrl}
                        size={40}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {user.fullName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {user.email}
                        </p>
                        <span className="mt-1 inline-block">
                          <RoleBadge role={user.role} />
                        </span>
                      </div>
                    </div>
                    <div className="my-1 h-px bg-slate-100" />
                    <ActionButton
                      type="button"
                      role="menuitem"
                      variant="admin-menu"
                      size="menu"
                      shape="rounded"
                      pending={signingOut}
                      pendingLabel={messages.auth.logoutLoading()}
                      icon={<LogOut size={16} className="text-slate-400" />}
                      iconPosition="left"
                      onClick={() => void signOut()}
                    >
                      Sign out
                    </ActionButton>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
