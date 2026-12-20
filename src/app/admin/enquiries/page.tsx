import type { Metadata } from "next";
import Link from "next/link";
import ExportButton from "@/components/admin/ExportButton";
import AdminEnquiriesTable from "@/components/admin/enquiries/AdminEnquiriesTable";
import EnquiryControls from "@/components/admin/enquiries/EnquiryControls";
import NewsletterTable from "@/components/admin/enquiries/NewsletterTable";
import FilterBar from "@/components/admin/kit/FilterBar";
import PageHeader from "@/components/admin/kit/PageHeader";
import StatusChip from "@/components/admin/kit/StatusChip";
import { requireAdmin } from "@/lib/auth/guards";
import {
  ADMIN_PAGE_SIZE,
  firstQueryParam,
  parseEnquiriesListParams,
  parseNewsletterListParams,
} from "@/lib/admin/management";
import { formatDateTime } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import {
  getAdminEnquiries,
  getAdminEnquiryDetail,
  getAdminEnquiryStats,
  getNewsletterSubscribers,
} from "@/server/queries/admin-m15";

export const metadata: Metadata = {
  title: "Enquiries | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const X = getIcon("X");
const sectionClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const raw = await searchParams;
  const tab = firstQueryParam(raw.tab) === "newsletter" ? "newsletter" : "inbox";

  if (tab === "newsletter") {
    const params = parseNewsletterListParams(raw);
    const list = await getNewsletterSubscribers(params);
    const exportParams = new URLSearchParams({ dataset: "newsletter" });
    if (params.q) exportParams.set("q", params.q);

    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Enquiries"
          subtitle="Manage incoming enquiries and newsletter subscribers."
          actions={
            <ExportButton
              exportHref={`/api/admin/export?${exportParams.toString()}`}
              label="Export subscribers"
            />
          }
        />

        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <Link
            href="/admin/enquiries"
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Inbox
          </Link>
          <Link
            href="/admin/enquiries?tab=newsletter"
            aria-current="page"
            className="rounded-lg bg-brand-dark px-4 py-2 text-sm font-semibold text-white"
          >
            Newsletter
          </Link>
        </div>

        <FilterBar
          filters={[
            {
              key: "q",
              label: "Search subscribers",
              type: "search",
              placeholder: "Search by email…",
            },
          ]}
        />

        <NewsletterTable
          rows={list.rows}
          total={list.total}
          page={list.page}
          pageSize={ADMIN_PAGE_SIZE}
          totalPages={list.totalPages}
        />
      </div>
    );
  }

  const params = parseEnquiriesListParams(raw);
  const selectedId = firstQueryParam(raw.enquiry) ?? null;
  const [stats, list, detail] = await Promise.all([
    getAdminEnquiryStats(),
    getAdminEnquiries(params),
    selectedId ? getAdminEnquiryDetail(selectedId) : Promise.resolve(null),
  ]);

  const closeParams = new URLSearchParams();
  for (const key of ["status", "source", "q", "page"] as const) {
    if (params[key]) closeParams.set(key, String(params[key]));
  }
  const closeHref = closeParams.toString()
    ? `/admin/enquiries?${closeParams.toString()}`
    : "/admin/enquiries";

  const statCards = [
    { label: "Total", value: stats.total },
    { label: "New", value: stats.new },
    { label: "In progress", value: stats.inProgress },
    { label: "Resolved", value: stats.resolved },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Enquiries"
        subtitle="Inbox for contact, trip and plan-your-trip messages."
      />

      <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <Link
          href="/admin/enquiries"
          aria-current="page"
          className="rounded-lg bg-brand-dark px-4 py-2 text-sm font-semibold text-white"
        >
          Inbox
        </Link>
        <Link
          href="/admin/enquiries?tab=newsletter"
          className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          Newsletter
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
            label: "Search enquiries",
            type: "search",
            placeholder: "Ref, name, email, phone or message…",
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            allLabel: "All statuses",
            options: [
              { value: "NEW", label: "New" },
              { value: "IN_PROGRESS", label: "In progress" },
              { value: "RESOLVED", label: "Resolved" },
            ],
          },
          {
            key: "source",
            label: "Source",
            type: "select",
            allLabel: "All sources",
            options: [
              { value: "CONTACT", label: "Contact" },
              { value: "TRIP", label: "Trip enquiry" },
              { value: "PLAN", label: "Plan your trip" },
            ],
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          <AdminEnquiriesTable
            rows={list.rows}
            total={list.total}
            page={list.page}
            pageSize={ADMIN_PAGE_SIZE}
            totalPages={list.totalPages}
          />
        </div>

        {detail && (
          <aside className="min-w-0">
            <div className={sectionClass}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-sans text-base font-bold text-slate-900">
                    {detail.ref ?? "Enquiry"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(detail.createdAt)}
                  </p>
                </div>
                <Link
                  href={closeHref}
                  aria-label="Close enquiry"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={16} />
                </Link>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusChip
                  status={detail.status}
                  label={
                    detail.status === "NEW"
                      ? "New"
                      : detail.status === "IN_PROGRESS"
                        ? "In progress"
                        : "Resolved"
                  }
                />
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {detail.source}
                </span>
              </div>

              <dl className="mt-4 flex flex-col gap-1 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Name</dt>
                  <dd className="font-medium text-slate-800">{detail.name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-800">{detail.email}</dd>
                </div>
                {detail.phone && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-medium text-slate-800">
                      {detail.phone}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Message
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {detail.message}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <a
                  href={`mailto:${detail.email}?subject=${encodeURIComponent(
                    `Re: your MGR Global Connect enquiry${detail.ref ? ` ${detail.ref}` : ""}`
                  )}`}
                  className="rounded-xl bg-brand-dark px-3.5 py-2 text-white transition-colors hover:bg-brand-dark-2"
                >
                  Reply by email
                </a>
                {detail.trip && (
                  <Link
                    href={`/admin/trips/${detail.trip.id}`}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                  >
                    View trip
                  </Link>
                )}
                {detail.user && (
                  <Link
                    href={`/admin/users?user=${detail.user.id}`}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                  >
                    View user
                  </Link>
                )}
                {detail.latestBooking && (
                  <Link
                    href={`/admin/bookings/${detail.latestBooking.id}`}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                  >
                    Latest booking {detail.latestBooking.ref}
                  </Link>
                )}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <EnquiryControls enquiry={detail} />
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
