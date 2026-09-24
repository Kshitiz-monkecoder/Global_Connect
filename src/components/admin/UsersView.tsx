"use client";

import { useMemo, useState } from "react";
import TopRolesTable from "@/components/admin/TopRolesTable";
import UserActivityPanel from "@/components/admin/UserActivityPanel";
import UserRoleBadge from "@/components/admin/UserRoleBadge";
import UserStatusBadge from "@/components/admin/UserStatusBadge";
import UserAvatar from "@/components/auth/UserAvatar";
import { adminUsers, platformRoles } from "@/data/admin";
import { getIcon } from "@/lib/icons";
import type { UserAccountStatus } from "@/types/admin";

const Search = getIcon("Search");
const ChevronDown = getIcon("ChevronDown");
const Filter = getIcon("Filter");

const STATUS_OPTIONS: Array<"All" | UserAccountStatus> = [
  "All",
  "Active",
  "Pending",
  "Inactive",
];

const selectClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 focus:border-brand-gold focus:outline-none";

export default function UsersView() {
  const [query, setQuery] = useState("");
  const [roleDraft, setRoleDraft] = useState("All");
  const [statusDraft, setStatusDraft] =
    useState<"All" | UserAccountStatus>("All");
  const [role, setRole] = useState("All");
  const [status, setStatus] = useState<"All" | UserAccountStatus>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return adminUsers.filter((user) => {
      const matchesQuery =
        !q ||
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.role.toLowerCase().includes(q);
      const matchesRole = role === "All" || user.role === role;
      const matchesStatus = status === "All" || user.status === status;
      return matchesQuery && matchesRole && matchesStatus;
    });
  }, [query, role, status]);

  const applyFilters = () => {
    setRole(roleDraft);
    setStatus(statusDraft);
  };

  const reset = () => {
    setQuery("");
    setRoleDraft("All");
    setStatusDraft("All");
    setRole("All");
    setStatus("All");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search users by name, email, or role..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={roleDraft}
          onChange={(event) => setRoleDraft(event.target.value)}
          aria-label="Filter by role"
          className={selectClass}
        >
          <option value="All">All Roles</option>
          {platformRoles.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <select
          value={statusDraft}
          onChange={(event) =>
            setStatusDraft(event.target.value as "All" | UserAccountStatus)
          }
          aria-label="Filter by status"
          className={selectClass}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option === "All" ? "All Status" : option}
            </option>
          ))}
        </select>

        <button
          type="button"
          title="Date range (demo)"
          className={`${selectClass} flex items-center gap-2`}
        >
          12 May, 2025 - 18 May, 2025
          <ChevronDown size={14} className="text-slate-400" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-50"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={applyFilters}
            className="flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
          >
            <Filter size={15} />
            Filter
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Recent Users
            </h2>
            <span
              title="Coming soon"
              className="cursor-not-allowed text-sm font-semibold text-slate-300"
            >
              View All
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Joined On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={user.name}
                          email={user.email}
                          size={34}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <UserRoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-4">
                      <UserStatusBadge status={user.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {user.joinedOn}
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-14 text-center text-sm text-slate-500"
                    >
                      No users match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <UserActivityPanel />
          <TopRolesTable />
        </div>
      </div>
    </div>
  );
}
