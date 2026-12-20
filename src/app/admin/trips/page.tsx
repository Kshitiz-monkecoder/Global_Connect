import type { Metadata } from "next";
import Link from "next/link";
import ExportButton from "@/components/admin/ExportButton";
import FilterBar from "@/components/admin/kit/FilterBar";
import PageHeader from "@/components/admin/kit/PageHeader";
import TripsTable from "@/components/admin/trips/TripsTable";
import { requireAdmin } from "@/lib/auth/guards";
import { getIcon } from "@/lib/icons";
import { parseAdminTripListParams } from "@/lib/admin/trips";
import {
  getAdminCountryOptions,
  getAdminTripStats,
  getAdminTrips,
} from "@/server/queries/admin-trips";

export const metadata: Metadata = {
  title: "Trips | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const Plus = getIcon("Plus");

export default async function AdminTripsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = parseAdminTripListParams(await searchParams);

  const [stats, list, countries] = await Promise.all([
    getAdminTripStats(),
    getAdminTrips(params),
    getAdminCountryOptions(),
  ]);

  const exportParams = new URLSearchParams({ dataset: "trips" });
  if (params.q) exportParams.set("q", params.q);
  if (params.country) exportParams.set("country", params.country);
  if (params.status) exportParams.set("status", params.status);

  const statCards = [
    { label: "Total trips", value: stats.total },
    { label: "Published", value: stats.published },
    { label: "Drafts", value: stats.drafts },
    { label: "No open departures", value: stats.noOpenDepartures },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Trips"
        subtitle="Create, edit, publish and retire trips across India and Japan."
        actions={
          <>
            <ExportButton
              exportHref={`/api/admin/export?${exportParams.toString()}`}
              label="Export CSV"
            />
            <Link
              href="/admin/trips/new"
              className="flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
            >
              <Plus size={16} />
              Add new trip
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {card.label}
            </p>
            <p className="mt-2 font-sans text-2xl font-bold text-slate-900">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <FilterBar
        filters={[
          {
            key: "q",
            label: "Search trips",
            type: "search",
            placeholder: "Search trips by title, route or slug…",
          },
          {
            key: "country",
            label: "Filter by country",
            type: "select",
            allLabel: "All countries",
            options: countries.map((country) => ({
              value: country.slug,
              label: country.name,
            })),
          },
          {
            key: "status",
            label: "Filter by status",
            type: "select",
            allLabel: "All statuses",
            options: [
              { value: "DRAFT", label: "Draft" },
              { value: "PUBLISHED", label: "Published" },
              { value: "ARCHIVED", label: "Archived" },
            ],
          },
        ]}
        clearKeys={["sort", "dir"]}
      />

      <TripsTable
        rows={list.rows}
        total={list.total}
        page={list.page}
        pageSize={list.pageSize}
        totalPages={list.totalPages}
        sort={{ key: params.sort, direction: params.dir }}
      />
    </div>
  );
}
