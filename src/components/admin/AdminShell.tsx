"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import UserAvatar from "@/components/auth/UserAvatar";
import RoleBadge from "@/components/auth/RoleBadge";
import ActionButton from "@/components/feedback/ActionButton";
import { adminNav } from "@/data/admin";
import { useSignOut } from "@/lib/hooks/useSignOut";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";
import type { AppRole } from "@/types/auth";

const Search = getIcon("Search");
const Bell = getIcon("Bell");
const Mail = getIcon("Mail");
const ChevronDown = getIcon("ChevronDown");
const LogOut = getIcon("LogOut");
const Menu = getIcon("Menu");
const X = getIcon("X");
const Calendar = getIcon("Calendar");

export interface AdminShellUser {
  fullName: string;
  email: string;
  avatarUrl: string | null;
  role: AppRole;
}

export default function AdminShell({
  user,
  children,
}: {
  user: AdminShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { signOut, pending: signingOut } = useSignOut({
    redirectTo: "/login",
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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
          <span className="font-sans text-base font-bold tracking-wide">
            GLOBAL CONNECT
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
                const active = pathname === item.href;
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
                      {active && (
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

            <div className="relative hidden max-w-md flex-1 md:block">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                placeholder="Search bookings, users, packages..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
              />
            </div>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 lg:flex"
              >
                <Calendar size={15} className="text-slate-400" />
                12 May, 2025 - 18 May, 2025
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              <button
                type="button"
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <Bell size={18} />
                <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  2
                </span>
              </button>

              <button
                type="button"
                aria-label="Messages"
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <Mail size={18} />
                <span className="absolute right-1 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  9
                </span>
              </button>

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
                      Super Admin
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
