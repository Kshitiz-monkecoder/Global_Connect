"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import Textarea from "@/components/admin/kit/Textarea";
import {
  ConfirmDialog,
  useConfirm,
} from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/messages";
import { updateBookingStatus } from "@/server/actions/admin-bookings";
import type { AdminBookingStatus } from "@/types/admin-bookings";

type StatusAction = "confirm" | "complete" | "cancel";

export interface BookingStatusActionsProps {
  bookingId: string;
  bookingRef: string;
  status: AdminBookingStatus;
  departureDate: string;
  allowedNext: AdminBookingStatus[];
  canComplete: boolean;
  hadPayments: boolean;
}

const primaryButtonClass =
  "rounded-xl bg-brand-dark px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50";
const outlineButtonClass =
  "rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";
const dangerButtonClass =
  "rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50";

export default function BookingStatusActions({
  bookingId,
  bookingRef,
  status,
  departureDate,
  allowedNext,
  canComplete,
  hadPayments,
}: BookingStatusActionsProps) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pendingAction, setPendingAction] = useState<StatusAction | null>(null);
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canConfirm = allowedNext.includes("CONFIRMED");
  const canCompleteTransition = allowedNext.includes("COMPLETED");
  const canCancel = allowedNext.includes("CANCELLED");

  if (!canConfirm && !canCompleteTransition && !canCancel) {
    return (
      <p className="text-xs text-slate-500">
        This booking is {status.toLowerCase()} — no further status changes are
        possible.
      </p>
    );
  }

  const promptRefund = async () => {
    const refund = await confirm({
      title: "Record a refund?",
      description:
        "Payments were received for this booking. Open the payments page to record a refund?",
      confirmLabel: "Record a refund",
      cancelLabel: "Not now",
    });
    if (refund) {
      router.push(`/admin/payments?booking=${bookingRef}`);
    }
  };

  const handleConfirm = async () => {
    if (!pendingAction || busy) return;
    if (pendingAction === "cancel" && reason.trim().length < 2) {
      setFieldError("Add a reason for cancelling this booking");
      return;
    }

    setBusy(true);
    setFieldError(null);
    const handle = toast.loading(messages.admin.bookingLoading());
    try {
      const result = await updateBookingStatus({
        bookingId,
        action: pendingAction,
        reason: pendingAction === "cancel" ? reason.trim() : undefined,
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        if (result.fieldErrors?.reason) setFieldError(result.fieldErrors.reason);
        return;
      }
      handle.update(
        messages.admin.bookingStatus(bookingRef, result.data.statusLabel),
        { kind: "success" }
      );
      const shouldPromptRefund =
        pendingAction === "cancel" && result.data.hadPayments;
      setPendingAction(null);
      setReason("");
      router.refresh();
      if (shouldPromptRefund) {
        window.setTimeout(() => {
          void promptRefund();
        }, 0);
      }
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  const dialogTitle =
    pendingAction === "confirm"
      ? `Confirm ${bookingRef}?`
      : pendingAction === "complete"
        ? `Mark ${bookingRef} as completed?`
        : `Cancel ${bookingRef}?`;

  const dialogDescription =
    pendingAction === "confirm"
      ? "The client will see this booking as Confirmed."
      : pendingAction === "complete"
        ? "The client will be able to leave a review for this trip."
        : "This releases the booking's seats and marks it Cancelled.";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canConfirm && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setReason("");
            setFieldError(null);
            setPendingAction("confirm");
          }}
          className={primaryButtonClass}
        >
          Confirm booking
        </button>
      )}

      {canCompleteTransition && (
        <button
          type="button"
          disabled={busy || !canComplete}
          title={
            canComplete
              ? undefined
              : `Available on or after ${formatDate(departureDate)}`
          }
          onClick={() => {
            setReason("");
            setFieldError(null);
            setPendingAction("complete");
          }}
          className={outlineButtonClass}
        >
          Mark completed
        </button>
      )}

      {canCancel && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setReason("");
            setFieldError(null);
            setPendingAction("cancel");
          }}
          className={dangerButtonClass}
        >
          Cancel booking
        </button>
      )}

      {canCompleteTransition && !canComplete && (
        <span className="text-xs text-slate-500">
          Completion available on or after {formatDate(departureDate)}.
        </span>
      )}

      <ConfirmDialog
        open={pendingAction !== null}
        title={dialogTitle}
        description={dialogDescription}
        confirmLabel={
          pendingAction === "confirm"
            ? "Confirm booking"
            : pendingAction === "complete"
              ? "Mark completed"
              : "Cancel booking"
        }
        cancelLabel="Keep booking"
        tone={pendingAction === "cancel" ? "danger" : "default"}
        confirmDisabled={busy || pendingAction === null}
        cancelDisabled={busy}
        onConfirm={() => void handleConfirm()}
        onCancel={() => {
          if (!busy) {
            setPendingAction(null);
            setFieldError(null);
          }
        }}
      >
        {pendingAction === "cancel" ? (
          <div className="flex flex-col gap-3">
            <Field
              label="Reason for cancellation"
              required
              error={fieldError}
              hint="Stored on the booking and shown to the client."
            >
              <Textarea
                rows={3}
                value={reason}
                maxLength={500}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (fieldError) setFieldError(null);
                }}
                placeholder="e.g. Customer requested cancellation"
              />
            </Field>
            {hadPayments && (
              <p className="text-xs text-slate-500">
                Payments have been recorded on this booking — you will be
                prompted to record a refund.
              </p>
            )}
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
