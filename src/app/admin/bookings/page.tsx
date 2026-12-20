import type { Metadata } from "next";
import Link from "next/link";
import ExportButton from "@/components/admin/ExportButton";
import AdminBookingsTable from "@/components/admin/bookings/AdminBookingsTable";
import FilterBar from "@/components/admin/kit/FilterBar";
import PageHeader from "@/components/admin/kit/PageHeader";
import { requireAdmin } from "@/lib/auth/guards";
import {
  BOOKING_PAGE_SIZE,
  BOOKING_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  parseAdminBookingListParams,
} from "@/lib/admin/bookings";
import { formatMoney } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import {
  getAdminBookingStats,
  getAdminBookings,
  getBookingFilterOptions,
} from "@/server/queries/admin-bookings";

export const metadata: Metadata = {
  title: "Bookings | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const Plus = getIcon("Plus");

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = parseAdminBookingListParams(await searchParams);

  const [stats, list, filters] = await Promise.all([
    getAdminBookingStats(),
    getAdminBookings(params),
    getBookingFilterOptions(),
  ]);

  const exportParams = new URLSearchParams({ dataset: "bookings" });
  const filterKeys = [
    "q",
    "status",
    "paymentStatus",
    "currency",
    "country",
    "trip",
    "travelFrom",
    "travelTo",
    "createdFrom",
    "createdTo",
    "departure",
  ] as const;
  for (const key of filterKeys) {
    if (params[key]) exportParams.set(key, params[key]);
  }

  const statCards = [
    { label: "Total bookings", value: String(stats.total) },
    { label: "Pending", value: String(stats.pending) },
    { label: "Confirmed", value: String(stats.confirmed) },
    { label: "Cancelled", value: String(stats.cancelled) },
    {
      label: "Confirmed value (₹)",
      value: formatMoney(stats.confirmedValue.INR, "INR"),
    },
    {
      label: "Confirmed value (¥)",
      value: formatMoney(stats.confirmedValue.JPY, "JPY"),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Bookings"
        subtitle="Search, review and manage every customer booking."
        actions={
          <>
            <ExportButton
              exportHref={`/api/admin/export?${exportParams.toString()}`}
              label="Export CSV"
            />
            <Link
              href="/admin/bookings/new"
              className="flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
            >
              <Plus size={16} />
              New booking
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {card.label}
            </p>
            <p className="mt-2 font-sans text-xl font-bold text-slate-900">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <FilterBar
        filters={[
          {
            key: "q",
            label: "Search bookings",
            type: "search",
            placeholder: "Ref, name, email or phone…",
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            allLabel: "All statuses",
            options: BOOKING_STATUS_OPTIONS,
          },
          {
            key: "paymentStatus",
            label: "Payment",
            type: "select",
            allLabel: "All payment statuses",
            options: PAYMENT_STATUS_OPTIONS,
          },
          {
            key: "currency",
            label: "Currency",
            type: "select",
            allLabel: "All currencies",
            options: [
              { value: "INR", label: "₹ INR" },
              { value: "JPY", label: "¥ JPY" },
            ],
          },
          {
            key: "country",
            label: "Country",
            type: "select",
            allLabel: "All countries",
            options: filters.countries.map((country) => ({
              value: country.slug,
              label: country.name,
            })),
          },
          {
            key: "trip",
            label: "Trip",
            type: "select",
            allLabel: "All trips",
            options: filters.trips.map((trip) => ({
              value: trip.id,
              label: trip.title,
            })),
          },
          {
            key: "travelFrom",
            label: "Travel from",
            type: "date",
          },
          {
            key: "travelTo",
            label: "Travel to",
            type: "date",
          },
          {
            key: "createdFrom",
            label: "Created from",
            type: "date",
          },
          {
            key: "createdTo",
            label: "Created to",
            type: "date",
          },
          {
            key: "departure",
            label: "Departure ID",
            type: "search",
            placeholder: "Departure ID…",
            className: "min-w-[10rem] max-w-[14rem]",
          },
        ]}
        clearKeys={["sort", "dir"]}
      />

      <AdminBookingsTable
        rows={list.rows}
        total={list.total}
        page={list.page}
        pageSize={BOOKING_PAGE_SIZE}
        totalPages={list.totalPages}
        sort={{ key: params.sort, direction: params.dir }}
      />
    </div>
  );
}
