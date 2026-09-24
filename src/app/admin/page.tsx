import BookingRevenueChart from "@/components/admin/charts/BookingRevenueChart";
import DonutChart from "@/components/admin/charts/DonutChart";
import EnquiriesOverview from "@/components/admin/EnquiriesOverview";
import RankedTable from "@/components/admin/RankedTable";
import RecentBookings from "@/components/admin/RecentBookings";
import StatCard from "@/components/admin/StatCard";
import {
  adminStats,
  bookingRevenueSeries,
  bookingStatusSlices,
  topDestinations,
  topSellingPackages,
} from "@/data/admin";
import { getIcon } from "@/lib/icons";

const TrendingUp = getIcon("TrendingUp");

export default function AdminDashboardPage() {
  const totalBookings = bookingStatusSlices.reduce(
    (sum, slice) => sum + slice.value,
    0
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {adminStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Bookings &amp; Revenue Overview
            </h2>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Bookings
              </span>
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Revenue (&#8377;)
              </span>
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
            <BookingRevenueChart data={bookingRevenueSeries} />
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <TrendingUp size={14} />
            16.8% more bookings this week
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Bookings by Status
          </h2>
          <div className="mt-4 flex flex-col items-center gap-5">
            <DonutChart
              slices={bookingStatusSlices}
              centerValue={totalBookings.toLocaleString("en-IN")}
              centerLabel="Total"
            />
            <ul className="flex w-full flex-col gap-2.5">
              {bookingStatusSlices.map((slice) => (
                <li key={slice.label} className="flex items-center gap-2.5 text-sm">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: slice.color }}
                  />
                  <span className="flex-1 text-slate-600">{slice.label}</span>
                  <span className="font-semibold text-slate-900">
                    {slice.value}
                  </span>
                  <span className="w-12 text-right text-xs text-slate-400">
                    {((slice.value / totalBookings) * 100).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentBookings />
        </div>
        <div>
          <EnquiriesOverview />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <RankedTable
          title="Top Destinations"
          columnLabel="Destination"
          rows={topDestinations}
          barMax={400}
        />
        <RankedTable
          title="Top Selling Packages"
          columnLabel="Package"
          rows={topSellingPackages}
        />
      </div>
    </div>
  );
}
