import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { features } from "@/config/features";
import DonutChart from "@/components/admin/charts/DonutChart";
import MultiLineChart from "@/components/admin/charts/MultiLineChart";
import ExportButton from "@/components/admin/ExportButton";
import StatCard from "@/components/admin/StatCard";
import TransfersView from "@/components/admin/TransfersView";
import {
  adminTransfers,
  transferSeries,
  transferStats,
  transferTypeSlices,
} from "@/data/admin";
import { getIcon } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Transfers | Global Connect Admin",
  robots: { index: false, follow: false },
};

const Plus = getIcon("Plus");
const TrendingUp = getIcon("TrendingUp");

export default function AdminTransfersPage() {
  if (!features.transfers) notFound();

  const typeTotal = transferTypeSlices.reduce(
    (sum, slice) => sum + slice.value,
    0
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-bold text-slate-900">
            Transfers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and track all airport &amp; local transfers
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
            Add New Transfer
          </button>
          <ExportButton
            filename="transfers.csv"
            header={[
              "Booking ID",
              "Customer",
              "Email",
              "Route",
              "Transfer Type",
              "Date & Time",
              "Status",
            ]}
            rows={adminTransfers.map((transfer) => [
              transfer.id,
              transfer.customerName,
              transfer.customerEmail,
              transfer.route,
              transfer.type,
              transfer.dateTime,
              transfer.status,
            ])}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {transferStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Transfers Overview
            </h2>
            <div className="flex items-center gap-4">
              {transferSeries.series.map((line) => (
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
              labels={transferSeries.labels}
              series={transferSeries.series}
              max={120}
            />
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <TrendingUp size={14} />
            9.4% more transfers this week
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Transfers by Type
          </h2>
          <div className="mt-4 flex flex-col items-center gap-5">
            <DonutChart
              slices={transferTypeSlices}
              centerValue={typeTotal.toLocaleString("en-IN")}
              centerLabel="Total Transfers"
            />
            <ul className="flex w-full flex-col gap-2.5">
              {transferTypeSlices.map((slice) => (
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
                    {((slice.value / typeTotal) * 100).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <TransfersView />
    </div>
  );
}
