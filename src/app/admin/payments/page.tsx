import type { Metadata } from "next";
import BarChart from "@/components/admin/charts/BarChart";
import DonutChart from "@/components/admin/charts/DonutChart";
import ExportButton from "@/components/admin/ExportButton";
import PaymentsView from "@/components/admin/PaymentsView";
import StatCard from "@/components/admin/StatCard";
import {
  adminPayments,
  paymentMethodSlices,
  paymentStats,
  revenueSeries,
} from "@/data/admin";
import { getIcon } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Payments | Global Connect Admin",
  robots: { index: false, follow: false },
};

const Plus = getIcon("Plus");
const TrendingUp = getIcon("TrendingUp");

export default function AdminPaymentsPage() {
  const methodTotal = paymentMethodSlices.reduce(
    (sum, slice) => sum + slice.percent,
    0
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-bold text-slate-900">
            Payments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track and manage all payments, refunds and transactions
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled
            title="Coming soon"
            className="flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus size={16} />
            Record Payment
          </button>
          <ExportButton
            filename="payments.csv"
            header={[
              "Transaction ID",
              "Booking ID",
              "User",
              "Phone",
              "Amount",
              "Method",
              "Status",
              "Date & Time",
            ]}
            rows={adminPayments.map((payment) => [
              payment.id,
              payment.bookingId,
              payment.userName,
              payment.userPhone,
              payment.amount,
              payment.method,
              payment.status,
              payment.dateTime,
            ])}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {paymentStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Revenue Overview
            </h2>
            <div className="flex items-center gap-4">
              {revenueSeries.series.map((line) => (
                <span
                  key={line.label}
                  className="flex items-center gap-1.5 text-xs text-slate-500"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: line.color }}
                  />
                  {line.label}
                </span>
              ))}
              <button
                type="button"
                disabled
                className="hidden cursor-not-allowed rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-400 sm:block"
              >
                This Week
              </button>
            </div>
          </div>

          <div className="mt-4">
            <BarChart
              labels={revenueSeries.labels}
              series={revenueSeries.series}
              max={80000}
            />
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <TrendingUp size={14} />
            12.8% more revenue this week
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Payment Methods
          </h2>
          <div className="mt-4 flex flex-col items-center gap-5">
            <DonutChart
              slices={paymentMethodSlices.map((slice) => ({
                label: slice.label,
                value: slice.percent,
                color: slice.color,
              }))}
              centerValue={"\u20b924,58,320"}
              centerLabel="Total Revenue"
            />
            <ul className="flex w-full flex-col gap-2.5">
              {paymentMethodSlices.map((slice) => (
                <li key={slice.label} className="flex items-center gap-2 text-sm">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: slice.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-slate-600">
                    {slice.label}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-[11px] text-slate-400">
                    {slice.amount}
                  </span>
                  <span className="w-11 shrink-0 text-right font-semibold text-slate-900">
                    {((slice.percent / methodTotal) * 100).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <PaymentsView />
    </div>
  );
}
