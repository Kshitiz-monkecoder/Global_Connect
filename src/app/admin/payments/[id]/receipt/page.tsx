import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReceiptPrintButton from "@/components/admin/payments/ReceiptPrintButton";
import { requireAdmin } from "@/lib/auth/guards";
import {
  PAYMENT_METHOD_LABELS,
} from "@/lib/admin/payments";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import { getAdminPaymentReceipt } from "@/server/queries/admin-payments";

export const metadata: Metadata = {
  title: "Payment receipt | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const ChevronLeft = getIcon("ChevronLeft");

export default async function AdminPaymentReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const receipt = await getAdminPaymentReceipt(id);
  if (!receipt) notFound();

  const { payment, booking, company } = receipt;
  const isRefund = payment.kind === "REFUND";

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/admin/payments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft size={15} />
          Back to payments
        </Link>
        <ReceiptPrintButton />
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 print:border-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="font-sans text-xl font-bold text-slate-900">
              {company.name}
            </p>
            <div className="mt-1 text-xs leading-relaxed text-slate-500">
              {company.address && <p>{company.address}</p>}
              {company.phone && <p>{company.phone}</p>}
              {company.email && <p>{company.email}</p>}
              {company.website && <p>{company.website}</p>}
            </div>
          </div>
          <div className="text-right">
            <h1 className="font-sans text-lg font-bold text-slate-900">
              {isRefund ? "Refund receipt" : "Payment receipt"}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Receipt ID {payment.id}
            </p>
            <p className="text-xs text-slate-500">
              {formatDateTime(payment.paidAt)}
            </p>
          </div>
        </header>

        <section className="grid grid-cols-1 gap-5 border-b border-slate-200 py-5 text-sm sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Customer
            </h2>
            <p className="mt-1 font-semibold text-slate-900">
              {booking.contactName}
            </p>
            <p className="text-xs text-slate-600">{booking.contactEmail}</p>
            <p className="text-xs text-slate-600">{booking.contactPhone}</p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Booking
            </h2>
            <p className="mt-1 font-semibold text-slate-900">{booking.ref}</p>
            <p className="text-xs text-slate-600">
              {booking.tripTitle} · {booking.countryName}
            </p>
            <p className="text-xs text-slate-600">
              Departure {formatDate(booking.departureDate)}
            </p>
            <p className="text-xs text-slate-500">
              Booking status: {booking.status} · Payment:{" "}
              {booking.paymentStatus}
            </p>
          </div>
        </section>

        <section className="border-b border-slate-200 py-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {isRefund ? "Refund details" : "Payment details"}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-500">Method</dt>
            <dd className="text-right font-medium text-slate-900">
              {PAYMENT_METHOD_LABELS[payment.method]}
            </dd>
            <dt className="text-slate-500">Reference</dt>
            <dd className="text-right font-medium text-slate-900">
              {payment.reference ?? "—"}
            </dd>
            {payment.note && (
              <>
                <dt className="text-slate-500">
                  {isRefund ? "Reason" : "Note"}
                </dt>
                <dd className="text-right font-medium text-slate-900">
                  {payment.note}
                </dd>
              </>
            )}
            <dt className="text-slate-500">Recorded by</dt>
            <dd className="text-right font-medium text-slate-900">
              {payment.recordedBy.fullName ??
                payment.recordedBy.email ??
                "Admin"}
            </dd>
          </dl>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-bold text-slate-900">
              {isRefund ? "Amount refunded" : "Amount received"}
            </span>
            <span
              className={`font-sans text-2xl font-extrabold ${
                isRefund ? "text-red-600" : "text-slate-900"
              }`}
            >
              {isRefund ? "−" : ""}
              {formatMoney(payment.amount, payment.currency)}
            </span>
          </div>
        </section>

        <section className="py-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Booking summary
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-500">
              {booking.adults} {booking.adults === 1 ? "adult" : "adults"} ×{" "}
              {formatMoney(booking.pricePerAdult, booking.currency)}
            </dt>
            <dd className="text-right font-medium text-slate-900">
              {formatMoney(
                booking.adults * booking.pricePerAdult,
                booking.currency
              )}
            </dd>
            {booking.children > 0 && (
              <>
                <dt className="text-slate-500">
                  {booking.children}{" "}
                  {booking.children === 1 ? "child" : "children"} ×{" "}
                  {formatMoney(booking.pricePerChild, booking.currency)}
                </dt>
                <dd className="text-right font-medium text-slate-900">
                  {formatMoney(
                    booking.children * booking.pricePerChild,
                    booking.currency
                  )}
                </dd>
              </>
            )}
            <dt className="border-t border-slate-200 pt-2 font-semibold text-slate-800">
              Booking total
            </dt>
            <dd className="border-t border-slate-200 pt-2 text-right font-semibold text-slate-900">
              {formatMoney(booking.totalAmount, booking.currency)}
            </dd>
            <dt className="text-slate-500">Net paid to date</dt>
            <dd className="text-right font-medium text-slate-900">
              {formatMoney(receipt.netPaid, booking.currency)}
            </dd>
            <dt className="text-slate-500">Balance due</dt>
            <dd className="text-right font-medium text-slate-900">
              {formatMoney(receipt.balanceDue, booking.currency)}
            </dd>
          </dl>
        </section>

        <footer className="mt-2 border-t border-slate-200 pt-4 text-xs text-slate-400">
          This is a computer-generated receipt. Payments are recorded in the
          booking&apos;s currency ({booking.currency}).
        </footer>
      </article>
    </div>
  );
}
