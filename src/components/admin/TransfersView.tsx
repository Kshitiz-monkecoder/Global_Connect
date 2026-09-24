"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import PopularRoutesTable from "@/components/admin/PopularRoutesTable";
import TopTransferPackagesTable from "@/components/admin/TopTransferPackagesTable";
import TransferStatusBadge from "@/components/admin/TransferStatusBadge";
import TransferTypeBadge from "@/components/admin/TransferTypeBadge";
import UserAvatar from "@/components/auth/UserAvatar";
import { adminTransfers, transferTypes } from "@/data/admin";
import { getIcon } from "@/lib/icons";
import type { TransferStatus } from "@/types/admin";

const Search = getIcon("Search");
const ChevronDown = getIcon("ChevronDown");
const Filter = getIcon("Filter");
const Ellipsis = getIcon("Ellipsis");

const STATUS_OPTIONS: Array<"All" | TransferStatus> = [
  "All",
  "Completed",
  "Pending",
  "Cancelled",
];

const selectClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 focus:border-brand-gold focus:outline-none";

export default function TransfersView() {
  const [query, setQuery] = useState("");
  const [typeDraft, setTypeDraft] = useState("All");
  const [statusDraft, setStatusDraft] = useState<"All" | TransferStatus>("All");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState<"All" | TransferStatus>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return adminTransfers.filter((transfer) => {
      const matchesQuery =
        !q ||
        transfer.id.toLowerCase().includes(q) ||
        transfer.customerName.toLowerCase().includes(q) ||
        transfer.customerEmail.toLowerCase().includes(q) ||
        transfer.route.toLowerCase().includes(q);
      const matchesType = type === "All" || transfer.type === type;
      const matchesStatus = status === "All" || transfer.status === status;
      return matchesQuery && matchesType && matchesStatus;
    });
  }, [query, type, status]);

  const applyFilters = () => {
    setType(typeDraft);
    setStatus(statusDraft);
  };

  const reset = () => {
    setQuery("");
    setTypeDraft("All");
    setStatusDraft("All");
    setType("All");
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
            placeholder="Search by booking ID, customer name..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={typeDraft}
          onChange={(event) => setTypeDraft(event.target.value)}
          aria-label="Filter by transfer type"
          className={selectClass}
        >
          <option value="All">All Transfer Types</option>
          {transferTypes.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <select
          value={statusDraft}
          onChange={(event) =>
            setStatusDraft(event.target.value as "All" | TransferStatus)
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

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Recent Transfers
          </h2>
          <span
            title="Coming soon"
            className="cursor-not-allowed text-sm font-semibold text-slate-300"
          >
            View All
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="w-16 px-5 py-3" />
                <th className="px-4 py-3 font-semibold">Booking ID</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">
                  Pickup / Drop Location
                </th>
                <th className="px-4 py-3 font-semibold">Transfer Type</th>
                <th className="px-4 py-3 font-semibold">Date &amp; Time</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((transfer) => (
                <tr
                  key={transfer.id}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-5 py-4">
                    <Image
                      src={transfer.image}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">
                    {transfer.id}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={transfer.customerName}
                        email={transfer.customerEmail}
                        size={34}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {transfer.customerName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {transfer.customerEmail}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    <span className="block max-w-[22rem]">{transfer.route}</span>
                  </td>
                  <td className="px-4 py-4">
                    <TransferTypeBadge type={transfer.type} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                    {transfer.dateTime}
                  </td>
                  <td className="px-4 py-4">
                    <TransferStatusBadge status={transfer.status} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      aria-label={`Actions for ${transfer.id}`}
                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Ellipsis size={17} />
                    </button>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-14 text-center text-sm text-slate-500"
                  >
                    No transfers match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <PopularRoutesTable />
        <TopTransferPackagesTable />
      </div>
    </div>
  );
}
