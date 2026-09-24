import type { Metadata } from "next";
import BookingsTable from "@/components/admin/BookingsTable";
import DonutChart from "@/components/admin/charts/DonutChart";
import ExportButton from "@/components/admin/ExportButton";
import StatCard from "@/components/admin/StatCard";
import { bookingRows, bookingStats, bookingStatusSlices } from "@/data/admin";
import { getIcon } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Bookings | Global Connect Admin",
  robots: { index: false, follow: false },
};

const Plus = getIcon("Plus");
const TrendingUp = getIcon("TrendingUp");
const Plane = getIcon("Plane");

export default function AdminBookingsPage() {
  const total = bookingStatusSlices.reduce(
    (sum, slice) => sum + slice.value,
    0
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-bold text-slate-900">
            Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and track all customer bookings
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
            New Booking
          </button>
          <ExportButton
            filename="bookings.csv"
            header={[
              "Booking ID",
              "Customer",
              "Email",
              "Package",
              "Destination",
              "Travel Date",
              "Nights",
              "Amount",
              "Status",
              "Payment",
              "Type",
            ]}
            rows={bookingRows.map((row) => [
              row.id,
              row.customerName,
              row.customerEmail,
              row.packageTitle,
              row.destination,
              row.travelDate,
              row.nights,
              row.amount,
              row.status,
              row.payment,
              row.type,
            ])}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {bookingStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Booking Status Overview
          </h2>

          <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
            <DonutChart
              slices={bookingStatusSlices}
              centerValue={total.toLocaleString("en-IN")}
              centerLabel="Total Bookings"
            />

            <ul className="flex w-full flex-1 flex-col gap-3">
              {bookingStatusSlices.map((slice) => (
                <li key={slice.label} className="flex items-center gap-3 text-sm">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: slice.color }}
                  />
                  <span className="flex-1 text-slate-600">{slice.label}</span>
                  <span className="font-semibold text-slate-900">
                    {slice.value}
                  </span>
                  <span className="w-12 text-right text-xs text-slate-400">
                    {((slice.value / total) * 100).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Booking Trend
          </h2>

          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Plane size={22} />
            </span>
            <div>
              <p className="flex items-center gap-1.5 font-sans text-2xl font-bold text-emerald-600">
                <TrendingUp size={20} />
                +8.6%
              </p>
              <p className="text-xs text-slate-500">vs last week</p>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-slate-600">
            More bookings this week compared to last week.
          </p>
        </div>
      </div>

      <BookingsTable />
    </div>
  );
}
