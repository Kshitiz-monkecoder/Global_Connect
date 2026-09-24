"use client";

import { useMemo, useState } from "react";
import PaymentMethodBadge from "@/components/admin/PaymentMethodBadge";
import PaymentStatusBadge from "@/components/admin/PaymentStatusBadge";
import PaymentSummaryCard from "@/components/admin/PaymentSummaryCard";
import RecentRefundsCard from "@/components/admin/RecentRefundsCard";
import TopRefundReasonsCard from "@/components/admin/TopRefundReasonsCard";
import UserAvatar from "@/components/auth/UserAvatar";
import { adminPayments, paymentMethods } from "@/data/admin";
import { getIcon } from "@/lib/icons";
import type { PaymentRecordStatus } from "@/types/admin";

const Search = getIcon("Search");
const ChevronDown = getIcon("ChevronDown");
const Filter = getIcon("Filter");
const Ellipsis = getIcon("Ellipsis");

const STATUS_OPTIONS: Array<"All" | PaymentRecordStatus> = [
  "All",
  "Completed",
  "Pending",
  "Failed",
  "Refunded",
];

const selectClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 focus:border-brand-gold focus:outline-none";

export default function PaymentsView() {
  const [query, setQuery] = useState("");
  const [methodDraft, setMethodDraft] = useState("All");
  const [statusDraft, setStatusDraft] =
    useState<"All" | PaymentRecordStatus>("All");
  const [method, setMethod] = useState("All");
  const [status, setStatus] = useState<"All" | PaymentRecordStatus>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return adminPayments.filter((payment) => {
      const matchesQuery =
        !q ||
        payment.id.toLowerCase().includes(q) ||
        payment.bookingId.toLowerCase().includes(q) ||
        payment.userName.toLowerCase().includes(q) ||
        payment.userPhone.toLowerCase().includes(q);
      const matchesMethod = method === "All" || payment.method === method;
      const matchesStatus = status === "All" || payment.status === status;
      return matchesQuery && matchesMethod && matchesStatus;
    });
  }, [query, method, status]);

  const applyFilters = () => {
    setMethod(methodDraft);
    setStatus(statusDraft);
  };

  const reset = () => {
    setQuery("");
    setMethodDraft("All");
    setStatusDraft("All");
    setMethod("All");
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
            placeholder="Search by transaction ID, booking ID, user..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={statusDraft}
          onChange={(event) =>
            setStatusDraft(event.target.value as "All" | PaymentRecordStatus)
          }
          aria-label="Filter by payment status"
          className={selectClass}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option === "All" ? "Payment Status" : option}
            </option>
          ))}
        </select>

        <select
          value={methodDraft}
          onChange={(event) => setMethodDraft(event.target.value)}
          aria-label="Filter by payment method"
          className={selectClass}
        >
          <option value="All">Payment Method</option>
          {paymentMethods.map((option) => (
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Recent Transactions
            </h2>
            <span className="text-xs text-slate-500">
              {filtered.length} results
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-semibold">Transaction ID</th>
                  <th className="px-4 py-3 font-semibold">Booking ID</th>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Date &amp; Time</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((payment) => (
                  <tr
                    key={payment.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                      {payment.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {payment.bookingId}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={payment.userName} size={34} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {payment.userName}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {payment.userPhone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">
                      {payment.amount}
                    </td>
                    <td className="px-4 py-4">
                      <PaymentMethodBadge method={payment.method} />
                    </td>
                    <td className="px-4 py-4">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {payment.dateTime}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        aria-label={`Actions for ${payment.id}`}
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
                      No payments match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <PaymentSummaryCard />
          <RecentRefundsCard />
          <TopRefundReasonsCard />
        </div>
      </div>
    </div>
  );
}
