"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import Select from "@/components/admin/kit/Select";
import Textarea from "@/components/admin/kit/Textarea";
import TextInput from "@/components/admin/kit/TextInput";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
} from "@/lib/admin/payments";
import { formatMoney } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import {
  lookupBookingForPayment,
  recordPayment,
} from "@/server/actions/payments";
import type {
  AdminPaymentBookingLookup,
  AdminPaymentMethod,
} from "@/types/admin-payments";

const Plus = getIcon("Plus");

function nowLocalValue(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export interface RecordPaymentDialogProps {
  initialBooking?: AdminPaymentBookingLookup | null;
  initialRef?: string;
  autoOpen?: boolean;
}

export default function RecordPaymentDialog({
  initialBooking = null,
  initialRef = "",
  autoOpen = false,
}: RecordPaymentDialogProps) {
  const router = useRouter();
  const toast = useToast();

  const [open, setOpen] = useState(autoOpen);
  const [booking, setBooking] = useState<AdminPaymentBookingLookup | null>(
    initialBooking
  );
  const [refInput, setRefInput] = useState(
    initialRef || initialBooking?.ref || ""
  );
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [amount, setAmount] = useState(
    initialBooking && initialBooking.balanceDue > 0
      ? String(initialBooking.balanceDue)
      : ""
  );
  const [method, setMethod] = useState<AdminPaymentMethod>("CASH");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [paidAt, setPaidAt] = useState(() => nowLocalValue());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const amountNumber = Number(amount);
  const validAmount =
    amount.trim() !== "" && Number.isInteger(amountNumber) && amountNumber > 0;
  const excess =
    booking && validAmount
      ? Math.max(0, amountNumber - booking.balanceDue)
      : 0;

  const handleLookup = async () => {
    if (lookupBusy) return;
    const ref = refInput.trim();
    if (!ref) {
      setLookupError("Enter a booking reference.");
      return;
    }
    setLookupBusy(true);
    setLookupError(null);
    try {
      const result = await lookupBookingForPayment(ref);
      if (!result.ok) {
        setLookupError(result.fieldErrors?.ref ?? result.error);
        setBooking(null);
        return;
      }
      setBooking(result.data);
      if (result.data.balanceDue > 0) {
        setAmount(String(result.data.balanceDue));
      } else {
        setAmount("");
      }
      setErrors({});
      setError(null);
    } catch {
      setLookupError(messages.common.genericFailure());
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (busy) return;
    setError(null);
    const nextErrors: Record<string, string> = {};
    if (!booking) nextErrors.bookingId = "Find a booking first.";
    if (!validAmount) nextErrors.amount = "Enter a payment amount.";
    const paidDate = new Date(paidAt);
    if (Number.isNaN(paidDate.getTime())) {
      nextErrors.paidAt = "Enter a valid payment date";
    } else if (paidDate.getTime() > Date.now()) {
      nextErrors.paidAt = messages.admin.paymentFuture();
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError(Object.values(nextErrors)[0]);
      return;
    }

    setBusy(true);
    setErrors({});
    const handle = toast.loading(messages.admin.paymentLoading());
    try {
      const result = await recordPayment({
        bookingId: booking!.bookingId,
        currency: booking!.currency,
        amount: amountNumber,
        method,
        reference: reference.trim(),
        note: note.trim(),
        paidAt: paidDate.toISOString(),
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setError(result.error);
        return;
      }
      handle.update(
        messages.admin.paymentSuccess(
          formatMoney(result.data.amount, result.data.currency)
        ),
        { kind: "success" }
      );
      if (result.data.paymentStatus === "PAID") {
        toast.info(messages.admin.paymentPaid(result.data.bookingRef));
      }
      setOpen(false);
      setBooking(null);
      setRefInput("");
      setAmount("");
      setReference("");
      setNote("");
      setErrors({});
      setError(null);
      router.refresh();
    } catch {
      handle.update(messages.admin.paymentFailure(), { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setError(null);
        }}
        className="flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
      >
        <Plus size={16} />
        Record payment
      </button>

      <ConfirmDialog
        open={open}
        title="Record payment"
        description="Record an offline payment against a booking. The booking's currency is fixed."
        confirmLabel={busy ? messages.admin.paymentLoading() : "Record payment"}
        cancelLabel="Cancel"
        confirmDisabled={busy || lookupBusy || !booking}
        cancelDisabled={busy}
        onConfirm={() => void handleSubmit()}
        onCancel={() => {
          if (!busy) setOpen(false);
        }}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-end gap-2">
              <Field
                label="Booking reference"
                required
                error={lookupError}
                className="flex-1"
              >
                <TextInput
                  value={refInput}
                  onChange={(event) => {
                    setRefInput(event.target.value);
                    if (booking) setBooking(null);
                    setLookupError(null);
                  }}
                  placeholder="GC-ABC123"
                  invalid={Boolean(lookupError)}
                />
              </Field>
              <button
                type="button"
                disabled={lookupBusy}
                onClick={() => void handleLookup()}
                className="h-[42px] shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {lookupBusy ? messages.admin.paymentLookupLoading() : "Find booking"}
              </button>
            </div>
            {errors.bookingId && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {errors.bookingId}
              </p>
            )}
          </div>

          {booking && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm">
              <p className="font-semibold text-slate-900">
                {booking.ref} · {booking.customerName}
              </p>
              <p className="text-xs text-slate-500">{booking.customerEmail}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>
                  Total {formatMoney(booking.totalAmount, booking.currency)}
                </span>
                <span>Paid {formatMoney(booking.netPaid, booking.currency)}</span>
                <span className="font-semibold text-slate-800">
                  Balance due {formatMoney(booking.balanceDue, booking.currency)}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Currency">
              <TextInput
                value={booking ? `${booking.currency} (fixed)` : ""}
                readOnly
                disabled
              />
            </Field>
            <Field label="Amount" required error={errors.amount}>
              <TextInput
                type="number"
                min={1}
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: "" }));
                }}
                invalid={Boolean(errors.amount)}
              />
            </Field>
            {excess > 0 && booking && (
              <p className="sm:col-span-2 text-xs font-medium text-amber-700">
                {messages.admin.paymentExcess(
                  formatMoney(excess, booking.currency)
                )}
              </p>
            )}
            <Field label="Method" required>
              <Select
                value={method}
                onChange={(event) =>
                  setMethod(event.target.value as AdminPaymentMethod)
                }
              >
                {PAYMENT_METHOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {PAYMENT_METHOD_LABELS[option.value]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reference (UTR / receipt no.)">
              <TextInput
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                maxLength={120}
              />
            </Field>
            <Field
              label="Payment date & time"
              required
              error={errors.paidAt}
              hint="Not in the future."
            >
              <TextInput
                type="datetime-local"
                value={paidAt}
                max={nowLocalValue()}
                onChange={(event) => setPaidAt(event.target.value)}
                invalid={Boolean(errors.paidAt)}
              />
            </Field>
            <Field label="Note (optional)" className="sm:col-span-2">
              <Textarea
                rows={2}
                value={note}
                maxLength={500}
                onChange={(event) => setNote(event.target.value)}
              />
            </Field>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          )}
        </div>
      </ConfirmDialog>
    </>
  );
}
