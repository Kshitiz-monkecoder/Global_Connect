"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import { CANCELLATION_REASONS } from "@/lib/account/schemas";
import { messages } from "@/lib/messages";
import { cancelBooking } from "@/server/actions/account";

export default function CancelBookingDialog({
  bookingRef,
  hadPayments,
}: {
  bookingRef: string;
  hadPayments: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [otherReason, setOtherReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const runningRef = useRef(false);

  function openDialog() {
    setReason("");
    setOtherReason("");
    setError(null);
    setOpen(true);
  }

  async function handleConfirm() {
    if (pending || runningRef.current) return;
    if (!reason) {
      setError("Choose a reason for cancelling.");
      return;
    }
    if (reason === "Other" && otherReason.trim().length < 3) {
      setError("Tell us a little more.");
      return;
    }

    setError(null);
    runningRef.current = true;
    setPending(true);
    const handle = toast.loading(messages.booking.cancelLoading());

    try {
      const result = await cancelBooking({
        ref: bookingRef,
        reason,
        otherReason: otherReason.trim(),
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setError(
          result.fieldErrors?.reason ??
            result.fieldErrors?.otherReason ??
            result.error
        );
        return;
      }

      handle.update(messages.booking.cancelSuccess(bookingRef), {
        kind: "success",
      });
      if (hadPayments || result.data.hadPayments) {
        toast.info(messages.booking.refundNote());
      }
      setOpen(false);
      router.refresh();
    } catch {
      const failure = messages.booking.cancelFailure();
      handle.update(failure, { kind: "error" });
      setError(failure);
    } finally {
      runningRef.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="danger"
        shape="pill"
        onClick={openDialog}
        className="print:hidden"
      >
        Cancel booking
      </Button>

      <ConfirmDialog
        open={open}
        title="Cancel this booking?"
        description="This releases your seats and cannot be undone."
        confirmLabel={
          pending ? messages.booking.cancelLoading() : "Cancel booking"
        }
        cancelLabel="Keep booking"
        tone="danger"
        confirmDisabled={pending}
        cancelDisabled={pending}
        onConfirm={() => {
          void handleConfirm();
        }}
        onCancel={() => {
          if (!pending) setOpen(false);
        }}
      >
        <div className="flex flex-col gap-3">
          <div>
            <label
              htmlFor="cancel-reason"
              className="block text-sm font-semibold text-ink"
            >
              Reason for cancelling
            </label>
            <select
              id="cancel-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={pending}
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:ring-2 focus:ring-tours-purple/40 disabled:opacity-60"
            >
              <option value="">Select a reason</option>
              {CANCELLATION_REASONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          {reason === "Other" && (
            <div>
              <label
                htmlFor="cancel-other-reason"
                className="block text-sm font-semibold text-ink"
              >
                Tell us more
              </label>
              <textarea
                id="cancel-other-reason"
                rows={3}
                maxLength={300}
                value={otherReason}
                onChange={(event) => setOtherReason(event.target.value)}
                disabled={pending}
                className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:ring-2 focus:ring-tours-purple/40 disabled:opacity-60"
              />
            </div>
          )}

          {error && <FormError message={error} />}
        </div>
      </ConfirmDialog>
    </>
  );
}
