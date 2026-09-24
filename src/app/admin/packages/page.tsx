import type { Metadata } from "next";
import ExportButton from "@/components/admin/ExportButton";
import FeaturedPackage from "@/components/admin/FeaturedPackage";
import PackagesBrowser from "@/components/admin/PackagesBrowser";
import StatCard from "@/components/admin/StatCard";
import { adminPackages, packageStats } from "@/data/admin";
import { getIcon } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Packages | Global Connect Admin",
  robots: { index: false, follow: false },
};

const Plus = getIcon("Plus");

export default function AdminPackagesPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-bold text-slate-900">
            Packages
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and explore all travel packages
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
            Add New Package
          </button>
          <ExportButton
            filename="packages.csv"
            header={[
              "ID",
              "Title",
              "Destination",
              "Country",
              "Duration",
              "Inclusions",
              "Price",
              "Original Price",
              "Status",
              "Rating",
              "Reviews",
              "Category",
            ]}
            rows={adminPackages.map((pkg) => [
              pkg.id,
              pkg.title,
              pkg.destination,
              pkg.country,
              pkg.duration,
              pkg.inclusions,
              pkg.price,
              pkg.originalPrice,
              pkg.status,
              pkg.rating,
              pkg.reviews,
              pkg.category,
            ])}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {packageStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <FeaturedPackage />

      <PackagesBrowser />
    </div>
  );
}
