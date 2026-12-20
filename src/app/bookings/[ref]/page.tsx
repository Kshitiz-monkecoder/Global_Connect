import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import Price from "@/components/currency/Price";
import PrintSummaryButton from "@/components/booking/PrintSummaryButton";
import CancelBookingDialog from "@/components/booking/CancelBookingDialog";
import ReviewForm from "@/components/booking/ReviewForm";
import { BookingLiveWatcher } from "@/components/realtime/BookingStatusWatchers";
import { getIcon } from "@/lib/icons";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { messages } from "@/lib/messages";
import { PAYMENT_METHOD_LABELS } from "@/lib/admin/payments";
import { normalizePaymentInstructions } from "@/lib/payments/instructions";
import { getCurrentUser } from "@/lib/auth/guards";
import {
  balanceDue,
  computeNetPaid,
} from "@/server/domain/payments";
import { getBookingByRefForViewer } from "@/server/queries/bookings";
import { getSiteSetting } from "@/server/queries/catalog";
import type { BookingView } from "@/types/booking";

const Check = getIcon("Check");
const Lock = getIcon("Lock");
const Star = getIcon("Star");

export const metadata: Metadata = {
  title: "Booking request received | MGR Global Connect",
  description: "Your MGR Global Connect booking request summary.",
  robots: { index: false, follow: false },
};

const STATUS_STYLES: Record<
  BookingView["status"],
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "bg-amber-100 text-amber-800",
  },
  CONFIRMED: {
    label: "Confirmed",
    className: "bg-emerald-100 text-emerald-700",
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-sky-100 text-sky-700",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-red-100 text-red-700",
  },
};

const STEPS = ["Requested", "Confirmed", "Completed"] as const;

function stepIndexFor(status: BookingView["status"]): number {
  if (status === "CONFIRMED") return 1;
  if (status === "COMPLETED") return 2;
  return 0;
}

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const { ref } = await params;
  const user = await getCurrentUser();
  if (!user) notFound();

  const booking = await getBookingByRefForViewer(ref, {
    id: user.id,
    role: user.role,
  });
  if (!booking) notFound();

  const paymentInstructions = normalizePaymentInstructions(
    await getSiteSetting<unknown>("payment_instructions")
  );
  const howToPay =
    booking.currency === "INR"
      ? paymentInstructions.INR
      : paymentInstructions.JPY;
  const netPaid = computeNetPaid(booking.payments);
  const remainingBalance = balanceDue(booking.totalAmount, booking.payments);

  const status = STATUS_STYLES[booking.status];
  const activeStep = stepIndexFor(booking.status);
  const totalTravellers = booking.adults + booking.children;

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const canCancel =
    (booking.status === "PENDING" || booking.status === "CONFIRMED") &&
    new Date(booking.departureDate).getTime() > todayUtc;
  const hadPayments =
    booking.paymentCount > 0 || booking.paymentStatus !== "UNPAID";

  return (
    <>
      <BookingLiveWatcher
        userId={user.id}
        bookingRef={booking.ref}
        initialStatus={booking.status}
      />
      <div className="print:hidden">
        <Header />
      </div>

      <main className="flex-1 bg-cream/40">
        <Container className="py-8 sm:py-10">
          <div className="flex flex-col gap-8">
            <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    <Check size={14} />
                    Request sent
                  </span>
                  <h1 className="mt-3 font-display text-3xl font-extrabold text-ink sm:text-4xl">
                    Booking request received
                  </h1>
                  <p className="mt-2 text-sm text-body">
                    Your reference is{" "}
                    <span className="font-semibold text-ink">
                      {booking.ref}
                    </span>
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${status.className}`}
                >
                  {status.label}
                </span>
              </div>

              {booking.status === "CANCELLED" ? (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  This booking has been cancelled.
                  {hadPayments && (
                    <span className="mt-1 block font-normal text-red-600">
                      {messages.booking.refundNote()}
                    </span>
                  )}
                </div>
              ) : (
                <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {STEPS.map((step, index) => {
                    const reached = index <= activeStep;
                    return (
                      <li
                        key={step}
                        className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${
                          reached
                            ? "border-tours-purple bg-tours-purple-soft/60 text-tours-purple"
                            : "border-line bg-white text-body"
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                            reached
                              ? "bg-tours-purple text-white"
                              : "bg-cream text-body"
                          }`}
                        >
                          {reached ? <Check size={13} /> : index + 1}
                        </span>
                        {step}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
              <div className="flex min-w-0 flex-col gap-6">
                <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-40">
                      <Image
                        src={booking.trip.heroImage}
                        alt={booking.trip.title}
                        fill
                        sizes="(max-width: 640px) 100vw, 160px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-tours-purple">
                        {booking.trip.countryName}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-bold text-ink">
                        {booking.trip.title}
                      </h2>
                      <p className="mt-1 text-xs text-body">
                        {booking.trip.route}
                      </p>
                      <Link
                        href={`/tours/${booking.trip.slug}`}
                        className="mt-2 inline-block text-xs font-semibold text-tours-purple hover:underline print:hidden"
                      >
                        View trip
                      </Link>
                    </div>
                  </div>
                  <dl className="grid grid-cols-1 gap-3 border-t border-line px-5 py-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-body">Departure date</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {formatDate(booking.departureDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-body">Travellers</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {booking.adults}{" "}
                        {booking.adults === 1 ? "adult" : "adults"}
                        {booking.children > 0 &&
                          `, ${booking.children} ${
                            booking.children === 1 ? "child" : "children"
                          }`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-body">Contact</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {booking.contactName}
                      </dd>
                      <dd className="text-xs text-body">
                        {booking.contactEmail} &middot; {booking.contactPhone}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-body">Payment</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {booking.paymentStatus === "UNPAID"
                          ? "Unpaid"
                          : booking.paymentStatus}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="font-display text-lg font-bold text-ink">
                    Travellers
                  </h2>
                  <ul className="mt-4 flex flex-col gap-3">
                    {booking.travellers.map((traveller) => (
                      <li
                        key={traveller.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3.5 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            {traveller.fullName}
                          </p>
                          <p className="mt-0.5 text-xs text-body">
                            {traveller.age} years
                            {traveller.nationality
                              ? ` · ${traveller.nationality}`
                              : ""}
                          </p>
                        </div>
                        <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold text-ink">
                          {traveller.kind === "ADULT" ? "Adult" : "Child"}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {booking.specialRequests && (
                    <div className="mt-4 rounded-xl bg-cream/60 p-3.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-body">
                        Special requests
                      </h3>
                      <p className="mt-1 text-sm text-ink">
                        {booking.specialRequests}
                      </p>
                    </div>
                  )}
                </section>

                {booking.status === "COMPLETED" && (
                  <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                    {booking.review ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="font-display text-lg font-bold text-ink">
                            Your review
                          </h2>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                              booking.review.status === "PENDING"
                                ? "bg-amber-100 text-amber-800"
                                : booking.review.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-line/50 text-body"
                            }`}
                          >
                            {booking.review.status === "PENDING"
                              ? "Awaiting approval"
                              : booking.review.status === "APPROVED"
                                ? "Published"
                                : "Hidden"}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, index) => (
                            <Star
                              key={index}
                              size={16}
                              className={
                                index < booking.review!.rating
                                  ? "fill-brand-gold text-brand-gold"
                                  : "text-line"
                              }
                            />
                          ))}
                        </div>
                        {booking.review.title && (
                          <h3 className="mt-3 text-sm font-bold text-ink">
                            {booking.review.title}
                          </h3>
                        )}
                        <p className="mt-1.5 text-sm leading-relaxed text-body">
                          {booking.review.body}
                        </p>
                      </>
                    ) : (
                      <>
                        <h2 className="font-display text-lg font-bold text-ink">
                          Rate your trip
                        </h2>
                        <p className="mt-1 text-xs text-body">
                          Tell other travellers about your experience. Reviews
                          appear after our team approves them.
                        </p>
                        <div className="mt-4">
                          <ReviewForm bookingRef={booking.ref} />
                        </div>
                      </>
                    )}
                  </section>
                )}

                <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="font-display text-lg font-bold text-ink">
                    Payments
                  </h2>
                  <p className="mt-2 text-sm font-semibold text-ink">
                    Paid {formatMoney(netPaid, booking.currency)} · Balance{" "}
                    {formatMoney(remainingBalance, booking.currency)}
                  </p>
                  {booking.payments.length === 0 ? (
                    <p className="mt-3 text-sm text-body">
                      No payments recorded yet.
                    </p>
                  ) : (
                    <ul className="mt-3 flex flex-col divide-y divide-line border-t border-line">
                      {booking.payments.map((payment) => (
                        <li
                          key={payment.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-ink">
                              {payment.kind === "PAYMENT" ? "Payment" : "Refund"}{" "}
                              · {PAYMENT_METHOD_LABELS[payment.method]}
                            </p>
                            <p className="text-xs text-body">
                              {formatDateTime(payment.paidAt)}
                              {payment.reference
                                ? ` · ${payment.reference}`
                                : ""}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 font-semibold ${
                              payment.kind === "REFUND"
                                ? "text-red-600"
                                : "text-ink"
                            }`}
                          >
                            {payment.kind === "REFUND" ? "−" : ""}
                            {formatMoney(payment.amount, payment.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {howToPay && (
                    <div className="mt-4 rounded-xl bg-cream/60 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-body">
                        How to pay
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                        {howToPay}
                      </p>
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="font-display text-lg font-bold text-ink">
                    What happens next
                  </h2>
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-cream/60 p-4 text-sm text-body">
                    <Lock
                      size={16}
                      className="mt-0.5 shrink-0 text-tours-purple"
                      aria-hidden="true"
                    />
                    <p>
                      Our team will confirm availability and share payment
                      details within 24 hours.
                    </p>
                  </div>
                </section>
              </div>

              <aside className="lg:sticky lg:top-6">
                <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                  <h2 className="font-display text-base font-bold text-ink">
                    Price summary
                  </h2>
                  <div className="mt-3 flex flex-col gap-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-body">
                        {booking.adults}{" "}
                        {booking.adults === 1 ? "adult" : "adults"} ×
                      </span>
                      <Price
                        amount={booking.pricePerAdult}
                        currency={booking.currency}
                        className="font-semibold text-ink"
                      />
                    </div>
                    {booking.children > 0 && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-body">
                          {booking.children}{" "}
                          {booking.children === 1 ? "child" : "children"} ×
                        </span>
                        <Price
                          amount={booking.pricePerChild}
                          currency={booking.currency}
                          className="font-semibold text-ink"
                        />
                      </div>
                    )}
                    <div className="mt-1 flex items-center justify-between gap-3 border-t border-line pt-3">
                      <span className="font-bold text-ink">Total</span>
                      <Price
                        amount={booking.totalAmount}
                        currency={booking.currency}
                        className="font-display text-2xl font-extrabold text-tours-purple"
                      />
                    </div>
                    <p className="text-right text-xs text-body">
                      Charged in {booking.currency} · {totalTravellers}{" "}
                      {totalTravellers === 1 ? "traveller" : "travellers"}
                    </p>
                    <p className="mt-3 rounded-xl bg-cream/60 px-3 py-2 text-center text-xs font-semibold text-ink">
                      Paid {formatMoney(netPaid, booking.currency)} · Balance{" "}
                      {formatMoney(remainingBalance, booking.currency)}
                    </p>
                  </div>
                  <p className="mt-4 rounded-xl bg-cream/60 p-3 text-xs text-body">
                    No payment has been taken. Our team will share payment
                    details after confirming availability.
                  </p>
                </div>
              </aside>
            </div>

            <div className="flex flex-wrap items-center gap-3 print:hidden">
              <Link
                href="/account/bookings"
                className="inline-flex items-center justify-center rounded-full bg-brand-dark px-6 py-3 text-sm font-semibold tracking-wide text-white transition-colors hover:bg-brand-dark-2"
              >
                View my bookings
              </Link>
              <PrintSummaryButton />
              {canCancel && (
                <CancelBookingDialog
                  bookingRef={booking.ref}
                  hadPayments={hadPayments}
                />
              )}
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-full border border-brand-dark/30 px-6 py-3 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-dark/5"
              >
                Contact us
              </Link>
            </div>
          </div>
        </Container>
      </main>

      <div className="print:hidden">
        <Footer />
      </div>
    </>
  );
}
