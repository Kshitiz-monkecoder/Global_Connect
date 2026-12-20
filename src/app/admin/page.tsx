import type { Metadata } from "next";
import Link from "next/link";
import DonutChart from "@/components/admin/charts/DonutChart";
import DashboardControls from "@/components/admin/dashboard/DashboardControls";
import DashboardStatCard from "@/components/admin/dashboard/DashboardStatCard";
import DashboardTrendChart from "@/components/admin/dashboard/DashboardTrendChart";
import StatusChip from "@/components/admin/kit/StatusChip";
import { requireAdmin } from "@/lib/auth/guards";
import { parseDashboardParams } from "@/lib/admin/dashboard";
import {
  formatDate,
  formatDateTime,
  formatMoney,
} from "@/lib/format";
import { getDashboardData } from "@/server/queries/dashboard";

export const metadata: Metadata = {
  title: "Admin Dashboard | MGR Global Connect",
  robots: { index: false, follow: false },
};

const sectionClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

function activityLabel(action: string): string {
  const labels: Record<string, string> = {
    "booking.create": "Booking created",
    "booking.confirm": "Booking confirmed",
    "booking.complete": "Booking completed",
    "booking.cancel": "Booking cancelled",
    "booking.note": "Internal note added",
    "booking.move_departure": "Departure moved",
    "payment.record": "Payment recorded",
    "payment.refund": "Refund recorded",
    "trip.create": "Trip created",
    "trip.update": "Trip updated",
    "trip.publish": "Trip published",
    "trip.unpublish": "Trip moved to drafts",
    "trip.archive": "Trip archived",
    "trip.delete": "Trip deleted",
    "trip.duplicate": "Trip duplicated",
    "departure.create": "Departure added",
    "departure.update": "Departure updated",
    "departure.open": "Sales opened",
    "departure.close": "Sales closed",
    "departure.delete": "Departure deleted",
    "country.update": "Destination updated",
    "country.activate": "Destination activated",
    "country.deactivate": "Destination hidden",
    "user.role": "User role changed",
    "user.disable": "User disabled",
    "user.enable": "User enabled",
    "user.create": "Client account created",
    "enquiry.update": "Enquiry updated",
    "review.approve": "Review approved",
    "review.hide": "Review hidden",
    "review.restore": "Review restored",
  };
  return labels[action] ?? action;
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = parseDashboardParams(await searchParams);
  const data = await getDashboardData(params);
  const { currency } = data.params;

  const statusTotal = data.statusSlices.reduce((sum, slice) => sum + slice.value, 0);
  const countryTotal = data.countrySlices.reduce((sum, slice) => sum + slice.bookings, 0);
  const attentionEmpty =
    data.attention.stalePending.length === 0 &&
    data.attention.upcomingUnpaid.length === 0 &&
    data.attention.noOpenDepartures.length === 0 &&
    data.attention.lowSeats.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-bold text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time overview ·{" "}
            {formatDate(`${data.params.from}T00:00:00.000Z`)} –{" "}
            {formatDate(`${data.params.to}T00:00:00.000Z`)} (Asia/Kolkata) ·{" "}
            {data.params.granularity === "day" ? "daily" : "weekly"} buckets
          </p>
        </div>
      </div>

      <DashboardControls
        range={data.params.range}
        from={data.params.from}
        to={data.params.to}
        currency={currency}
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {data.cards.map((card) => (
          <DashboardStatCard key={card.key} card={card} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className={`${sectionClass} min-w-0 xl:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Bookings &amp; revenue over time
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Bookings
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Net payments ({currency})
              </span>
            </div>
          </div>
          <div className="mt-3">
            <DashboardTrendChart
              labels={data.trend.labels}
              bookings={data.trend.bookings}
              revenue={data.trend.revenue}
              currency={currency}
            />
          </div>
          {data.trend.bookings.every((value) => value === 0) &&
            data.trend.revenue.every((value) => value === 0) && (
              <p className="mt-2 text-xs text-slate-500">
                No bookings or payments in this period yet.
              </p>
            )}
          {data.approxCombinedInr !== null && data.fxJpyPerInr !== null && (
            <p className="mt-3 text-xs text-slate-500">
              ≈ {formatMoney(data.approxCombinedInr, "INR")} combined in ₹
              (approximate, using 1 INR = {data.fxJpyPerInr} JPY)
            </p>
          )}
        </section>

        <section className={`${sectionClass} min-w-0`}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Bookings by status
          </h2>
          {statusTotal === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No bookings in this period yet.
            </p>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-5">
              <DonutChart
                slices={data.statusSlices}
                centerValue={String(statusTotal)}
                centerLabel="Bookings"
              />
              <ul className="flex w-full flex-col gap-2.5">
                {data.statusSlices.map((slice) => (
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
                      {((slice.value / statusTotal) * 100).toFixed(1)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className={`${sectionClass} min-w-0`}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Bookings by country
          </h2>
          {countryTotal === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No bookings by country yet.
            </p>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-5">
              <DonutChart
                slices={data.countrySlices.map((slice) => ({
                  label: slice.country,
                  value: slice.bookings,
                  color: slice.color,
                }))}
                centerValue={String(countryTotal)}
                centerLabel="Bookings"
              />
              <ul className="flex w-full flex-col gap-2.5">
                {data.countrySlices.map((slice) => (
                  <li key={slice.country} className="flex items-center gap-2.5 text-sm">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: slice.color }}
                    />
                    <span className="flex-1 text-slate-600">{slice.country}</span>
                    <span className="font-semibold text-slate-900">
                      {slice.bookings}
                    </span>
                    <span className="w-12 text-right text-xs text-slate-400">
                      {((slice.bookings / countryTotal) * 100).toFixed(1)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className={`${sectionClass} min-w-0`}>
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Top trips by bookings
            </h2>
            <Link
              href="/admin/trips"
              className="text-xs font-semibold text-brand-gold-dark hover:underline"
            >
              View all
            </Link>
          </div>
          {data.topTrips.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No bookings in this period yet.
            </p>
          ) : (
            <ol className="mt-3 flex flex-col divide-y divide-slate-100">
              {data.topTrips.map((trip, index) => (
                <li
                  key={trip.tripId}
                  className="flex items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="w-5 shrink-0 text-xs font-semibold text-slate-400">
                      {index + 1}
                    </span>
                    <Link
                      href={`/admin/trips/${trip.tripId}`}
                      className="truncate font-medium text-slate-800 hover:text-brand-dark hover:underline"
                    >
                      {trip.title}
                    </Link>
                  </div>
                  <div className="shrink-0 text-right text-xs text-slate-500">
                    <p className="font-semibold text-slate-800">
                      {trip.bookings} bookings
                    </p>
                    <p>{formatMoney(trip.revenue, currency)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={`${sectionClass} min-w-0`}>
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Enquiries
            </h2>
            <Link
              href="/admin/enquiries"
              className="text-xs font-semibold text-brand-gold-dark hover:underline"
            >
              Open inbox
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { label: "New", value: data.enquiries.new, href: "/admin/enquiries?status=NEW" },
              { label: "In progress", value: data.enquiries.inProgress, href: "/admin/enquiries?status=IN_PROGRESS" },
              { label: "Resolved", value: data.enquiries.resolved, href: "/admin/enquiries?status=RESOLVED" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-xl border border-slate-200 px-2 py-2.5 hover:bg-slate-50"
              >
                <p className="font-sans text-lg font-bold text-slate-900">
                  {item.value}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  {item.label}
                </p>
              </Link>
            ))}
          </div>
          {data.enquiries.recent.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No enquiries yet.</p>
          ) : (
            <ul className="mt-3 flex flex-col divide-y divide-slate-100">
              {data.enquiries.recent.map((enquiry) => (
                <li key={enquiry.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <Link
                    href={`/admin/enquiries?enquiry=${enquiry.id}`}
                    className="min-w-0 truncate font-semibold text-slate-800 hover:underline"
                  >
                    {enquiry.ref ?? enquiry.name}
                  </Link>
                  <StatusChip
                    status={enquiry.status}
                    label={
                      enquiry.status === "NEW"
                        ? "New"
                        : enquiry.status === "IN_PROGRESS"
                          ? "In progress"
                          : "Resolved"
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className={`${sectionClass} min-w-0 xl:col-span-2`}>
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Recent bookings
            </h2>
            <Link
              href="/admin/bookings"
              className="text-xs font-semibold text-brand-gold-dark hover:underline"
            >
              View all
            </Link>
          </div>
          {data.recentBookings.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No bookings yet. New booking requests will appear here.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col divide-y divide-slate-100">
              {data.recentBookings.map((booking) => (
                <li
                  key={booking.id}
                  className="flex flex-wrap items-center gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/bookings/${booking.id}`}
                      className="font-semibold text-slate-900 hover:text-brand-dark hover:underline"
                    >
                      {booking.ref}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      {booking.contactName} · {booking.tripTitle}
                    </p>
                  </div>
                  <StatusChip status={booking.status} />
                  <div className="w-24 shrink-0 text-right text-sm font-semibold text-slate-900">
                    {formatMoney(booking.amount, booking.currency)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${sectionClass} min-w-0`}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Needs attention
          </h2>
          {attentionEmpty ? (
            <p className="mt-4 text-sm text-slate-500">
              Nothing needs attention right now.
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              {data.attention.stalePending.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Pending &gt; 24 hours ({data.attention.stalePending.length})
                  </h3>
                  <ul className="mt-1.5 flex flex-col gap-1.5 text-xs">
                    {data.attention.stalePending.map((booking) => (
                      <li key={booking.id} className="flex justify-between gap-2">
                        <Link
                          href={`/admin/bookings/${booking.id}`}
                          className="font-semibold text-slate-800 hover:underline"
                        >
                          {booking.ref}
                        </Link>
                        <span className="text-slate-500">
                          {booking.days} day{booking.days === 1 ? "" : "s"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {data.attention.upcomingUnpaid.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Departures ≤ 14 days with unpaid balance
                  </h3>
                  <ul className="mt-1.5 flex flex-col gap-1.5 text-xs">
                    {data.attention.upcomingUnpaid.map((booking) => (
                      <li key={booking.id} className="flex justify-between gap-2">
                        <Link
                          href={`/admin/bookings/${booking.id}`}
                          className="font-semibold text-slate-800 hover:underline"
                        >
                          {booking.ref}
                        </Link>
                        <span className="text-slate-500">
                          {formatDate(booking.departureDate)} ·{" "}
                          {formatMoney(booking.balanceDue, booking.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {data.attention.noOpenDepartures.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Trips with no open departures
                  </h3>
                  <ul className="mt-1.5 flex flex-col gap-1.5 text-xs">
                    {data.attention.noOpenDepartures.map((trip) => (
                      <li key={trip.id} className="flex justify-between gap-2">
                        <Link
                          href={`/admin/trips/${trip.id}`}
                          className="truncate font-semibold text-slate-800 hover:underline"
                        >
                          {trip.title}
                        </Link>
                        <span className="shrink-0 text-slate-500">{trip.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {data.attention.lowSeats.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Departures with ≤ 3 seats left
                  </h3>
                  <ul className="mt-1.5 flex flex-col gap-1.5 text-xs">
                    {data.attention.lowSeats.map((departure) => (
                      <li
                        key={departure.departureId}
                        className="flex justify-between gap-2"
                      >
                        <Link
                          href={`/admin/trips/${departure.tripId}`}
                          className="truncate font-semibold text-slate-800 hover:underline"
                        >
                          {departure.tripTitle}
                        </Link>
                        <span className="shrink-0 text-slate-500">
                          {formatDate(departure.startDate)} ·{" "}
                          {departure.seatsLeft === 0
                            ? "Sold out"
                            : `${departure.seatsLeft} left`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <section className={sectionClass}>
        <h2 className="font-sans text-base font-bold text-slate-900">
          Recent admin activity
        </h2>
        {data.activity.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No admin activity yet.
          </p>
        ) : (
          <ol className="mt-3 flex flex-col divide-y divide-slate-100">
            {data.activity.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {activityLabel(item.action)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.actorName} · {item.entity}
                  </p>
                </div>
                <time className="text-xs text-slate-400">
                  {formatDateTime(item.createdAt)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
