import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import BookingNotesPanel from "@/components/admin/bookings/BookingNotesPanel";
import BookingStatusActions from "@/components/admin/bookings/BookingStatusActions";
import MoveDepartureForm from "@/components/admin/bookings/MoveDepartureForm";
import RecordRefundDialog from "@/components/admin/payments/RecordRefundDialog";
import PageHeader from "@/components/admin/kit/PageHeader";
import StatusChip from "@/components/admin/kit/StatusChip";
import UserAvatar from "@/components/auth/UserAvatar";
import { requireAdmin } from "@/lib/auth/guards";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/admin/bookings";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import { getAdminBookingDetail } from "@/server/queries/admin-bookings";

export const metadata: Metadata = {
  title: "Booking detail | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const ChevronLeft = getIcon("ChevronLeft");
const Eye = getIcon("Eye");

const sectionClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

function activityLabel(action: string): string {
  const labels: Record<string, string> = {
    "booking.create": "Booking created",
    "booking.confirm": "Booking confirmed",
    "booking.complete": "Booking marked completed",
    "booking.cancel": "Booking cancelled",
    "booking.note": "Internal note added",
    "booking.move_departure": "Departure moved",
    "payment.record": "Payment recorded",
    "payment.refund": "Refund recorded",
  };
  return labels[action] ?? action;
}

export default async function AdminBookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const booking = await getAdminBookingDetail(id);
  if (!booking) notFound();
  const refundParam = Array.isArray(query.refund) ? query.refund[0] : query.refund;

  const travellerCount = booking.adults + booking.children;
  const canMove =
    booking.status === "PENDING" || booking.status === "CONFIRMED";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft size={15} />
          Back to bookings
        </Link>
      </div>

      <PageHeader
        title={`Booking ${booking.bookingRef}`}
        subtitle={`Created ${formatDateTime(booking.createdAt)} · ${
          PAYMENT_STATUS_LABELS[booking.paymentStatus]
        }`}
        actions={
          <>
            <Link
              href={`/bookings/${booking.bookingRef}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Eye size={16} />
              Client view
            </Link>
            <Link
              href={`/admin/trips/${booking.trip.id}`}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              View trip
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusChip status={booking.status} />
        <StatusChip status={booking.paymentStatus} />
        {booking.status === "CANCELLED" && booking.cancelledReason && (
          <span className="text-xs text-slate-500">
            Cancelled {booking.cancelledAt ? formatDateTime(booking.cancelledAt) : ""} · Reason: {booking.cancelledReason}
          </span>
        )}
      </div>

      <section className={sectionClass}>
        <h2 className="font-sans text-base font-bold text-slate-900">
          Booking actions
        </h2>
        <div className="mt-4">
          <BookingStatusActions
            bookingId={booking.id}
            bookingRef={booking.bookingRef}
            status={booking.status}
            departureDate={booking.departure.startDate}
            allowedNext={booking.allowedNext}
            canComplete={booking.canComplete}
            hadPayments={booking.hadPayments}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={sectionClass}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Customer
          </h2>
          <div className="mt-4 flex items-start gap-3">
            <UserAvatar
              name={booking.user.fullName ?? booking.contactName}
              email={booking.user.email ?? booking.contactEmail}
              src={booking.user.avatarUrl}
              size={44}
            />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">{booking.contactName}</p>
              <p className="text-sm text-slate-600">{booking.contactEmail}</p>
              <p className="text-sm text-slate-600">{booking.contactPhone}</p>
              {booking.user.fullName && (
                <p className="mt-1 text-xs text-slate-500">
                  Account: {booking.user.fullName}
                  {booking.user.phone ? ` · ${booking.user.phone}` : ""} ·{" "}
                  {booking.user.role === "admin" ? "Admin" : "Client"}
                </p>
              )}
              <Link
                href={`/admin/users?q=${encodeURIComponent(booking.contactEmail)}`}
                className="mt-2 inline-block text-xs font-semibold text-brand-gold-dark hover:underline"
              >
                View profile
              </Link>
            </div>
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Trip &amp; departure
          </h2>
          <div className="mt-4 flex items-start gap-3">
            {booking.trip.heroImage ? (
              <Image
                src={booking.trip.heroImage}
                alt={booking.trip.title}
                width={64}
                height={48}
                className="h-12 w-16 shrink-0 rounded-lg object-cover"
              />
            ) : null}
            <div className="min-w-0">
              <Link
                href={`/admin/trips/${booking.trip.id}`}
                className="font-semibold text-slate-900 hover:text-brand-dark hover:underline"
              >
                {booking.trip.title}
              </Link>
              <p className="text-xs text-slate-500">
                {booking.trip.countryName} · {booking.trip.route}
              </p>
              <p className="mt-1 text-sm text-slate-700">
                Departure: {formatDate(booking.departure.startDate)}
              </p>
              <p className="text-xs text-slate-500">
                {booking.departure.seatsBooked} / {booking.departure.seatsTotal}{" "}
                seats booked · {booking.departure.seatsLeft} left ·{" "}
                {booking.departure.status === "OPEN" ? "Open" : "Closed"}
              </p>
            </div>
          </div>

          {canMove && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <MoveDepartureForm
                bookingId={booking.id}
                bookingRef={booking.bookingRef}
                currentDepartureId={booking.departure.id}
                currentDepartureDate={booking.departure.startDate}
                departures={booking.trip.departures}
                travellerCount={travellerCount}
              />
            </div>
          )}
        </section>
      </div>

      <section className={sectionClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Travellers
          </h2>
          <span className="text-xs text-slate-500">
            {booking.adults} {booking.adults === 1 ? "adult" : "adults"}
            {booking.children > 0
              ? ` · ${booking.children} ${booking.children === 1 ? "child" : "children"}`
              : ""}
          </span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2.5 font-semibold">Name</th>
                <th className="px-3 py-2.5 font-semibold">Kind</th>
                <th className="px-3 py-2.5 font-semibold">Age</th>
                <th className="px-3 py-2.5 font-semibold">Nationality</th>
                <th className="px-3 py-2.5 font-semibold">Passport</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {booking.travellers.map((traveller) => (
                <tr key={traveller.id}>
                  <td className="px-3 py-3 font-medium text-slate-900">
                    {traveller.fullName}
                  </td>
                  <td className="px-3 py-3">
                    <StatusChip
                      status={traveller.kind === "ADULT" ? "active" : "pending"}
                      label={traveller.kind === "ADULT" ? "Adult" : "Child"}
                    />
                  </td>
                  <td className="px-3 py-3 text-slate-700">{traveller.age}</td>
                  <td className="px-3 py-3 text-slate-700">
                    {traveller.nationality ?? "—"}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-700">
                    {traveller.passportNumber ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {booking.specialRequests && (
          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Special requests
            </h3>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
              {booking.specialRequests}
            </p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={sectionClass}>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Price breakdown
          </h2>
          <dl className="mt-4 flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-600">
                {booking.adults} {booking.adults === 1 ? "adult" : "adults"} ×{" "}
                {formatMoney(booking.pricePerAdult, booking.currency)}
              </dt>
              <dd className="font-semibold text-slate-900">
                {formatMoney(
                  booking.adults * booking.pricePerAdult,
                  booking.currency
                )}
              </dd>
            </div>
            {booking.children > 0 && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-600">
                  {booking.children}{" "}
                  {booking.children === 1 ? "child" : "children"} ×{" "}
                  {formatMoney(booking.pricePerChild, booking.currency)}
                </dt>
                <dd className="font-semibold text-slate-900">
                  {formatMoney(
                    booking.children * booking.pricePerChild,
                    booking.currency
                  )}
                </dd>
              </div>
            )}
            <div className="mt-1 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <dt className="font-bold text-slate-900">Total</dt>
              <dd className="font-sans text-xl font-bold text-slate-900">
                {formatMoney(booking.totalAmount, booking.currency)}
              </dd>
            </div>
            <p className="text-right text-xs text-slate-500">
              Stored in {booking.currency} · updated{" "}
              {formatDateTime(booking.updatedAt)}
            </p>
          </dl>
        </section>

        <section className={sectionClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-base font-bold text-slate-900">
              Payments
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {booking.netPaid > 0 && (
                <RecordRefundDialog
                  bookingId={booking.id}
                  bookingRef={booking.bookingRef}
                  currency={booking.currency}
                  netPaid={booking.netPaid}
                  autoOpen={refundParam === "1"}
                />
              )}
              <Link
                href={`/admin/payments?booking=${booking.bookingRef}`}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Record payment
              </Link>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
              Net paid {formatMoney(booking.netPaid, booking.currency)}
            </span>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">
              Balance {formatMoney(booking.balanceDue, booking.currency)}
            </span>
          </div>

          {booking.payments.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
              No payments recorded yet.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="px-3 py-2.5 font-semibold">Date</th>
                    <th className="px-3 py-2.5 font-semibold">Kind</th>
                    <th className="px-3 py-2.5 font-semibold">Method</th>
                    <th className="px-3 py-2.5 font-semibold">Amount</th>
                    <th className="px-3 py-2.5 font-semibold">Reference / By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {booking.payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                        {formatDateTime(payment.paidAt)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusChip
                          status={payment.kind === "PAYMENT" ? "paid" : "refunded"}
                          label={payment.kind === "PAYMENT" ? "Payment" : "Refund"}
                        />
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {PAYMENT_METHOD_LABELS[payment.method]}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-slate-900">
                        {payment.kind === "REFUND" ? "−" : ""}
                        {formatMoney(payment.amount, payment.currency)}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500">
                        <p>{payment.reference ?? "—"}</p>
                        <p>
                          {payment.recordedBy.fullName ??
                            payment.recordedBy.email ??
                            "Admin"}
                        </p>
                        {payment.note && <p>{payment.note}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className={sectionClass}>
        <h2 className="font-sans text-base font-bold text-slate-900">
          Internal notes
        </h2>
        <div className="mt-4">
          <BookingNotesPanel bookingId={booking.id} notes={booking.notes} />
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="font-sans text-base font-bold text-slate-900">
          Activity timeline
        </h2>
        {booking.activity.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No activity recorded yet.</p>
        ) : (
          <ol className="mt-4 flex flex-col gap-3">
            {booking.activity.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 text-sm last:border-b-0 last:pb-0"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {activityLabel(item.action)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.actor.fullName ?? item.actor.email ?? "Admin"}
                    {typeof item.meta.reason === "string" && item.meta.reason
                      ? ` · ${item.meta.reason}`
                      : ""}
                    {typeof item.meta.reprice === "boolean"
                      ? ` · ${item.meta.reprice ? "re-priced" : "kept price snapshot"}`
                      : ""}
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
