"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import StatusBadge from "@/components/admin/StatusBadge";
import UserAvatar from "@/components/auth/UserAvatar";
import { bookingRows, bookingTypes } from "@/data/admin";
import { pageList } from "@/lib/admin/pagination";
import { getIcon } from "@/lib/icons";
import type { BookingStatus, PaymentStatus } from "@/types/admin";

const Search = getIcon("Search");
const ChevronDown = getIcon("ChevronDown");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");
const Filter = getIcon("Filter");
const Ellipsis = getIcon("Ellipsis");

const PAGE_SIZE = 6;
const STATUS_OPTIONS: Array<"All" | BookingStatus> = [
  "All",
  "Confirmed",
  "Pending",
  "Cancelled",
  "Refunded",
];

const CUSTOMER_AVATARS = [
  "/images/avatars/traveler-1.svg",
  "/images/avatars/traveler-2.svg",
  "/images/avatars/traveler-3.svg",
];

const paymentStyles: Record<PaymentStatus, { dot: string; text: string }> = {
  Paid: { dot: "bg-emerald-500", text: "text-emerald-700" },
  Pending: { dot: "bg-amber-500", text: "text-amber-700" },
  Failed: { dot: "bg-red-500", text: "text-red-600" },
};

const selectClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 focus:border-brand-gold focus:outline-none";

export default function BookingsTable() {
  const [query, setQuery] = useState("");
  const [statusDraft, setStatusDraft] = useState<"All" | BookingStatus>("All");
  const [typeDraft, setTypeDraft] = useState("All");
  const [status, setStatus] = useState<"All" | BookingStatus>("All");
  const [type, setType] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookingRows.filter((row) => {
      const matchesQuery =
        !q ||
        row.id.toLowerCase().includes(q) ||
        row.customerName.toLowerCase().includes(q) ||
        row.customerEmail.toLowerCase().includes(q) ||
        row.packageTitle.toLowerCase().includes(q) ||
        row.destination.toLowerCase().includes(q);
      const matchesStatus = status === "All" || row.status === status;
      const matchesType = type === "All" || row.type === type;
      return matchesQuery && matchesStatus && matchesType;
    });
  }, [query, status, type]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const pages = pageList(currentPage, totalPages);

  const allSelected =
    pageRows.length > 0 &&
    pageRows.every((row) => selected.includes(row.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelected((prev) =>
        prev.filter((id) => !pageRows.some((row) => row.id === id))
      );
    } else {
      setSelected((prev) =>
        Array.from(new Set([...prev, ...pageRows.map((row) => row.id)]))
      );
    }
  };

  const toggleOne = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
    );
  };

  const applyFilters = () => {
    setStatus(statusDraft);
    setType(typeDraft);
    setPage(1);
  };

  const reset = () => {
    setQuery("");
    setStatusDraft("All");
    setTypeDraft("All");
    setStatus("All");
    setType("All");
    setPage(1);
    setSelected([]);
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
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search by booking ID, customer name..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={statusDraft}
          onChange={(event) =>
            setStatusDraft(event.target.value as "All" | BookingStatus)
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

        <select
          value={typeDraft}
          onChange={(event) => setTypeDraft(event.target.value)}
          aria-label="Filter by type"
          className={selectClass}
        >
          <option value="All">All Types</option>
          {bookingTypes.map((option) => (
            <option key={option} value={option}>
              {option}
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
            All Bookings
          </h2>
          <span className="text-xs text-slate-500">
            {filtered.length} results
          </span>
        </div>

        {selected.length > 0 && (
          <div className="flex items-center justify-between gap-3 bg-slate-50 px-5 py-2.5 text-sm text-slate-600">
            <span>
              <span className="font-semibold text-slate-900">
                {selected.length}
              </span>{" "}
              selected
            </span>
            <button
              type="button"
              onClick={() => setSelected([])}
              className="font-semibold text-brand-gold-dark hover:underline"
            >
              Clear
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="w-12 px-5 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all bookings on this page"
                    className="h-4 w-4 rounded border-slate-300 accent-brand-dark"
                  />
                </th>
                <th className="px-4 py-3 font-semibold">Booking ID</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">
                  Package / Destination
                </th>
                <th className="px-4 py-3 font-semibold">Travel Date</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((row, index) => (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-5 py-4">
                    <input
                      type="checkbox"
                      checked={selected.includes(row.id)}
                      onChange={() => toggleOne(row.id)}
                      aria-label={`Select ${row.id}`}
                      className="h-4 w-4 rounded border-slate-300 accent-brand-dark"
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">
                    {row.id}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={row.customerName}
                        email={row.customerEmail}
                        src={
                          CUSTOMER_AVATARS[
                            (start + index) % CUSTOMER_AVATARS.length
                          ]
                        }
                        size={34}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {row.customerName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {row.customerEmail}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <Image
                        src={row.image}
                        alt=""
                        width={40}
                        height={40}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {row.packageTitle}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {row.destination}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <p className="text-slate-700">{row.travelDate}</p>
                    <p className="text-xs text-slate-500">
                      {row.nights} Nights
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">
                    {row.amount}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${paymentStyles[row.payment].dot}`}
                      />
                      <span className={paymentStyles[row.payment].text}>
                        {row.payment}
                      </span>
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      aria-label={`Actions for ${row.id}`}
                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Ellipsis size={17} />
                    </button>
                  </td>
                </tr>
              ))}

              {pageRows.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-5 py-14 text-center text-sm text-slate-500"
                  >
                    No bookings match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 p-5 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing {filtered.length === 0 ? 0 : start + 1} -{" "}
            {Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}{" "}
            bookings
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>

            {pages.map((value, index) =>
              value === "..." ? (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1.5 text-sm text-slate-400"
                >
                  &hellip;
                </span>
              ) : (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPage(value)}
                  aria-current={value === currentPage ? "page" : undefined}
                  className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition-colors ${
                    value === currentPage
                      ? "bg-brand-dark text-white"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {value}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
