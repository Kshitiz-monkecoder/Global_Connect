"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import Select from "@/components/admin/kit/Select";
import TextInput from "@/components/admin/kit/TextInput";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import {
  PAYMENT_METHOD_OPTIONS,
  REFUND_REASONS,
} from "@/lib/admin/payments";
import type { Currency } from "@/config/currency";
import { formatMoney } from "@/lib/format";
import { messages } from "@/lib/messages";
import { recordRefund } from "@/server/actions/payments";
import type { AdminPaymentMethod } from "@/types/admin-payments";

export interface RecordRefundDialogProps {
  bookingId: string;
  bookingRef: string;
  currency: Currency;
  netPaid: number;
  autoOpen?: boolean;
}

export default function RecordRefundDialog({
  bookingId,
  bookingRef,
  currency,
  netPaid,
  autoOpen = false,
}: RecordRefundDialogProps) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(autoOpen && netPaid > 0);
  const [amount, setAmount] = useState(String(netPaid));
  const [reasonChoice, setReasonChoice] = useState<string>(
    REFUND_REASONS[0]
  );
  const [otherReason, setOtherReason] = useState("");
  const [method, setMethod] = useState<AdminPaymentMethod>("BANK_TRANSFER");
  const [reference, setReference] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (netPaid <= 0) return null;

  const amountNumber = Number(amount);
  const validAmount =
    amount.trim() !== "" &&
    Number.isInteger(amountNumber) &&
    amountNumber >= 1 &&
    amountNumber <= netPaid;

  const handleSubmit = async () => {
    if (busy) return;
    setError(null);
    const nextErrors: Record<string, string> = {};
    if (!validAmount) {
      nextErrors.amount = `Enter an amount between 1 and ${formatMoney(
        netPaid,
        currency
      )}`;
    }
    const reason =
      reasonChoice === "Other" ? otherReason.trim() : reasonChoice;
    if (!reason || reason.length < 2) {
      nextErrors.reason = messages.admin.paymentReasonRequired();
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError(Object.values(nextErrors)[0]);
      return;
    }

    setBusy(true);
    setErrors({});
    const handle = toast.loading(messages.admin.paymentRefundLoading());
    try {
      const result = await recordRefund({
        bookingId,
        amount: amountNumber,
        reason,
        method,
        reference: reference.trim(),
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setError(result.error);
        return;
      }
      handle.update(
        messages.admin.paymentRefundSuccess(
          formatMoney(result.data.amount, result.data.currency)
        ),
        { kind: "success" }
      );
      setOpen(false);
      setError(null);
      router.refresh();
    } catch {
      handle.update(messages.admin.paymentRefundFailure(), { kind: "error" });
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
        className="rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
      >
        Record refund
      </button>

      <ConfirmDialog
        open={open}
        title={`Record refund · ${bookingRef}`}
        description="Refunds are recorded as an opposite ledger entry. Mistakes are corrected with another entry and a note."
        confirmLabel={busy ? messages.admin.paymentRefundLoading() : "Record refund"}
        cancelLabel="Cancel"
        tone="danger"
        confirmDisabled={busy}
        cancelDisabled={busy}
        onConfirm={() => void handleSubmit()}
        onCancel={() => {
          if (!busy) setOpen(false);
        }}
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Refund amount"
              required
              error={errors.amount}
              hint={`Maximum ${formatMoney(netPaid, currency)}`}
            >
              <TextInput
                type="number"
                min={1}
                max={netPaid}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                invalid={Boolean(errors.amount)}
              />
            </Field>
            <Field label="Currency">
              <TextInput value={`${currency} (fixed)`} readOnly disabled />
            </Field>
            <Field label="Reason" required error={errors.reason}>
              <Select
                value={reasonChoice}
                onChange={(event) => {
                  setReasonChoice(event.target.value);
                  if (errors.reason) setErrors((prev) => ({ ...prev, reason: "" }));
                }}
              >
                {REFUND_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Method">
              <Select
                value={method}
                onChange={(event) =>
                  setMethod(event.target.value as AdminPaymentMethod)
                }
              >
                {PAYMENT_METHOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            {reasonChoice === "Other" && (
              <Field label="Enter the reason" required className="sm:col-span-2">
                <TextInput
                  value={otherReason}
                  onChange={(event) => setOtherReason(event.target.value)}
                  maxLength={250}
                />
              </Field>
            )}
            <Field label="Reference (optional)" className="sm:col-span-2">
              <TextInput
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                maxLength={120}
                placeholder="Bank refund reference"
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
