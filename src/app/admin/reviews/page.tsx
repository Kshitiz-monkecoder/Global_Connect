import type { Metadata } from "next";
import Link from "next/link";
import FilterBar from "@/components/admin/kit/FilterBar";
import PageHeader from "@/components/admin/kit/PageHeader";
import AdminReviewsTable from "@/components/admin/reviews/AdminReviewsTable";
import { requireAdmin } from "@/lib/auth/guards";
import { ADMIN_PAGE_SIZE, parseReviewsListParams } from "@/lib/admin/management";
import {
  getAdminReviews,
  getAdminReviewStats,
  getAdminTripRatingTables,
} from "@/server/queries/admin-m15";
import type { AdminTripRatingRow } from "@/types/admin-m15";

export const metadata: Metadata = {
  title: "Reviews | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const sectionClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

function TripRatingTable({
  title,
  rows,
}: {
  title: string;
  rows: AdminTripRatingRow[];
}) {
  return (
    <section className={sectionClass}>
      <h2 className="font-sans text-base font-bold text-slate-900">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          No approved reviews yet.
        </p>
      ) : (
        <ol className="mt-3 flex flex-col divide-y divide-slate-100">
          {rows.map((trip, index) => (
            <li
              key={trip.id}
              className="flex items-center justify-between gap-3 py-2.5 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="w-5 shrink-0 text-xs font-semibold text-slate-400">
                  {index + 1}
                </span>
                <Link
                  href={`/admin/trips/${trip.id}`}
                  className="min-w-0 truncate font-medium text-slate-800 hover:text-brand-dark hover:underline"
                >
                  {trip.title}
                </Link>
              </div>
              <div className="shrink-0 text-right text-xs text-slate-500">
                <p className="font-semibold text-slate-800">
                  {trip.ratingAvg.toFixed(1)} / 5
                </p>
                <p>{trip.reviewCount} reviews</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = parseReviewsListParams(await searchParams);

  const [stats, list, tables] = await Promise.all([
    getAdminReviewStats(),
    getAdminReviews(params),
    getAdminTripRatingTables(),
  ]);

  const statCards = [
    { label: "Total reviews", value: String(stats.total) },
    { label: "Pending", value: String(stats.pending) },
    { label: "Approved", value: String(stats.approved) },
    { label: "Hidden", value: String(stats.hidden) },
    {
      label: "Average approved rating",
      value: stats.averageRating > 0 ? stats.averageRating.toFixed(1) : "—",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reviews"
        subtitle="Moderate trip reviews; approving or hiding updates the trip rating."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {statCards.map((card) => (
          <div key={card.label} className={sectionClass}>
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
            label: "Search reviews",
            type: "search",
            placeholder: "Customer, trip or review text…",
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            allLabel: "All statuses",
            options: [
              { value: "PENDING", label: "Pending" },
              { value: "APPROVED", label: "Approved" },
              { value: "HIDDEN", label: "Hidden" },
            ],
          },
        ]}
      />

      <AdminReviewsTable
        rows={list.rows}
        total={list.total}
        page={list.page}
        pageSize={ADMIN_PAGE_SIZE}
        totalPages={list.totalPages}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <TripRatingTable title="Top rated trips" rows={tables.topRated} />
        <TripRatingTable title="Most reviewed trips" rows={tables.mostReviewed} />
      </div>
    </div>
  );
}
