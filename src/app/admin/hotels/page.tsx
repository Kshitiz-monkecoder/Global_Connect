import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { features } from "@/config/features";
import DonutChart from "@/components/admin/charts/DonutChart";
import MultiLineChart from "@/components/admin/charts/MultiLineChart";
import ExportButton from "@/components/admin/ExportButton";
import HotelsView from "@/components/admin/HotelsView";
import StatCard from "@/components/admin/StatCard";
import {
  adminHotels,
  hotelSeries,
  hotelStats,
  hotelStatusSlices,
} from "@/data/admin";
import { getIcon } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Hotels | Global Connect Admin",
  robots: { index: false, follow: false },
};

const Plus = getIcon("Plus");
const TrendingUp = getIcon("TrendingUp");

export default function AdminHotelsPage() {
  if (!features.hotels) notFound();

  const hotelTotal = hotelStatusSlices.reduce(
    (sum, slice) => sum + slice.value,
    0
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-bold text-slate-900">Hotels</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and explore all hotel listings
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
            Add New Hotel
          </button>
          <ExportButton
            filename="hotels.csv"
            header={[
              "Hotel ID",
              "Name",
              "Location",
              "City",
              "Type",
              "Rating",
              "Reviews",
              "Price / Night",
              "Status",
            ]}
            rows={adminHotels.map((hotel) => [
              hotel.id,
              hotel.name,
              hotel.location,
              hotel.city,
              hotel.type,
              hotel.rating,
              hotel.reviews,
              hotel.price,
              hotel.status,
            ])}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {hotelStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Hotel Listings Overview
            </h2>
            <div className="flex items-center gap-4">
              {hotelSeries.series.map((line) => (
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
            <MultiLineChart
              labels={hotelSeries.labels}
              series={hotelSeries.series}
              max={800}
            />
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <TrendingUp size={14} />
            12.5% more hotels listed this week
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Hotel Status
          </h2>
          <div className="mt-4 flex flex-col items-center gap-5">
            <DonutChart
              slices={hotelStatusSlices}
              centerValue={hotelTotal.toLocaleString("en-IN")}
              centerLabel="Total Hotels"
            />
            <ul className="flex w-full flex-col gap-2.5">
              {hotelStatusSlices.map((slice) => (
                <li key={slice.label} className="flex items-center gap-2 text-sm">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: slice.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-slate-600">
                    {slice.label}
                  </span>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {slice.value}
                  </span>
                  <span className="w-11 shrink-0 text-right text-xs text-slate-400">
                    {((slice.value / hotelTotal) * 100).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <HotelsView />
    </div>
  );
}
