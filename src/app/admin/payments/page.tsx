import type { Metadata } from "next";
import Link from "next/link";
import DonutChart from "@/components/admin/charts/DonutChart";
import MultiLineChart from "@/components/admin/charts/MultiLineChart";
import ExportButton from "@/components/admin/ExportButton";
import FilterBar from "@/components/admin/kit/FilterBar";
import PageHeader from "@/components/admin/kit/PageHeader";
import AdminPaymentsTable from "@/components/admin/payments/AdminPaymentsTable";
import RecordPaymentDialog from "@/components/admin/payments/RecordPaymentDialog";
import { requireAdmin } from "@/lib/auth/guards";
import {
  PAYMENT_CHART_COLORS,
  PAYMENT_KIND_OPTIONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_PAGE_SIZE,
  parseAdminPaymentListParams,
  parseChartCurrency,
} from "@/lib/admin/payments";
import { formatDate, formatMoney } from "@/lib/format";
import {
  getAdminPaymentsPageData,
  getPaymentBookingLookupByRef,
} from "@/server/queries/admin-payments";

export const metadata: Metadata = {
  title: "Payments | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const sectionClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const raw = await searchParams;
  const params = parseAdminPaymentListParams(raw);
  const chartCurrency = parseChartCurrency(raw.chartCurrency);
  const bookingRef = firstParam(raw.booking);

  const [data, initialBooking] = await Promise.all([
    getAdminPaymentsPageData(params, chartCurrency),
    bookingRef ? getPaymentBookingLookupByRef(bookingRef) : Promise.resolve(null),
  ]);

  const exportParams = new URLSearchParams({ dataset: "payments" });
  for (const key of ["q", "method", "kind", "dateFrom", "dateTo"] as const) {
    if (params[key]) exportParams.set(key, params[key]);
  }

  const baseParams = new URLSearchParams();
  for (const key of ["q", "method", "kind", "dateFrom", "dateTo", "page"] as const) {
    if (params[key] !== "" && params[key] !== 1) {
      baseParams.set(key, String(params[key]));
    }
  }
  const chartHref = (currency: "INR" | "JPY") => {
    const copy = new URLSearchParams(baseParams.toString());
    copy.set("chartCurrency", currency);
    return `/admin/payments?${copy.toString()}`;
  };

  const methodSlices = data.methodSlices.map((slice) => ({
    label: PAYMENT_METHOD_LABELS[slice.method],
    value: slice.amount,
    color: PAYMENT_CHART_COLORS[slice.method] ?? "#94a3b8",
  }));
  const methodTotal = methodSlices.reduce((sum, slice) => sum + slice.value, 0);
  const chartMax = Math.max(1, ...data.monthly.collected, ...data.monthly.refunds);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Payments"
        subtitle="Record offline payments and refunds, and track real money numbers."
        actions={
          <>
            <ExportButton
              exportHref={`/api/admin/export?${exportParams.toString()}`}
              label="Export CSV"
            />
            <RecordPaymentDialog
              initialBooking={initialBooking}
              initialRef={bookingRef ?? ""}
              autoOpen={Boolean(bookingRef)}
            />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {(["INR", "JPY"] as const).map((currency) => {
          const stats = data.stats[currency];
          return (
            <section key={currency} className={sectionClass}>
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-base font-bold text-slate-900">
                  {currency === "INR" ? "₹ INR" : "¥ JPY"}
                </h2>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {currency}
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Collected this month
                  </dt>
                  <dd className="mt-1 font-sans text-xl font-bold text-slate-900">
                    {formatMoney(stats.collectedThisMonth, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Refunds
                  </dt>
                  <dd className="mt-1 font-sans text-xl font-bold text-slate-900">
                    {formatMoney(stats.refunds, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Outstanding (confirmed)
                  </dt>
                  <dd className="mt-1 font-sans text-xl font-bold text-slate-900">
                    {formatMoney(stats.outstandingConfirmed, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Unpaid confirmed
                  </dt>
                  <dd className="mt-1 font-sans text-xl font-bold text-slate-900">
                    {stats.unpaidConfirmed}
                  </dd>
                </div>
              </dl>
            </section>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className={`${sectionClass} min-w-0 xl:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Collected vs refunded
            </h2>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 p-1">
              {(["INR", "JPY"] as const).map((currency) => (
                <Link
                  key={currency}
                  href={chartHref(currency)}
                  scroll={false}
                  aria-current={chartCurrency === currency ? "true" : undefined}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    chartCurrency === currency
                      ? "bg-brand-dark text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {currency === "INR" ? "₹ INR" : "¥ JPY"}
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Collected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              Refunded
            </span>
          </div>
          <div className="mt-3">
            <MultiLineChart
              labels={data.monthly.labels}
              series={[
                {
                  label: "Collected",
                  color: "#10b981",
                  values: data.monthly.collected,
                },
                {
                  label: "Refunded",
                  color: "#ef4444",
                  values: data.monthly.refunds,
                },
              ]}
              max={chartMax}
            />
          </div>
        </section>

        <section className={`${sectionClass} min-w-0`}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Payment methods
            <span className="ml-2 text-xs font-normal text-slate-400">
              {chartCurrency}
            </span>
          </h2>
          {methodSlices.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No payments recorded in {chartCurrency} yet.
            </p>
          ) : (
            <div className="mt-3 flex flex-col items-center gap-4">
              <DonutChart
                slices={methodSlices}
                centerValue={formatMoney(methodTotal, chartCurrency)}
                centerLabel="Collected"
              />
              <ul className="flex w-full flex-col gap-2">
                {methodSlices.map((slice) => (
                  <li
                    key={slice.label}
                    className="flex items-center gap-2 text-sm"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: slice.color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-slate-600">
                      {slice.label}
                    </span>
                    <span className="shrink-0 font-semibold text-slate-900">
                      {formatMoney(slice.value, chartCurrency)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className={`${sectionClass} min-w-0 xl:col-span-2`}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Recent refunds
          </h2>
          {data.recentRefunds.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No refunds yet.</p>
          ) : (
            <ul className="mt-3 flex flex-col divide-y divide-slate-100">
              {data.recentRefunds.map((refund) => (
                <li
                  key={refund.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {refund.bookingRef} · {refund.customerName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {formatDate(refund.paidAt)} ·{" "}
                      {PAYMENT_METHOD_LABELS[refund.method]}
                      {refund.note ? ` · ${refund.note}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-red-600">
                    −{formatMoney(refund.amount, refund.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${sectionClass} min-w-0`}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Ledger notes
          </h2>
          <ul className="mt-3 flex flex-col gap-2 text-xs leading-relaxed text-slate-500">
            <li>
              Payments are immutable — they can only be corrected with an
              opposite entry and a note.
            </li>
            <li>
              Each booking is recorded and shown in its own currency (₹ or ¥).
            </li>
            <li>
              Payment status is derived automatically from the ledger: Unpaid,
              Partial, Paid or Refunded.
            </li>
          </ul>
        </section>
      </div>

      <FilterBar
        filters={[
          {
            key: "q",
            label: "Search payments",
            type: "search",
            placeholder: "Booking ref, customer or reference…",
          },
          {
            key: "method",
            label: "Method",
            type: "select",
            allLabel: "All methods",
            options: PAYMENT_METHOD_OPTIONS,
          },
          {
            key: "kind",
            label: "Kind",
            type: "select",
            allLabel: "Payments & refunds",
            options: PAYMENT_KIND_OPTIONS,
          },
          { key: "dateFrom", label: "Paid from", type: "date" },
          { key: "dateTo", label: "Paid to", type: "date" },
        ]}
      />

      <AdminPaymentsTable
        rows={data.list.rows}
        total={data.list.total}
        page={data.list.page}
        pageSize={PAYMENT_PAGE_SIZE}
        totalPages={data.list.totalPages}
      />
    </div>
  );
}
