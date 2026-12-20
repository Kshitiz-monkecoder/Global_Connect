"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import Select from "@/components/admin/kit/Select";
import Toggle from "@/components/admin/kit/Toggle";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/messages";
import { moveBookingDeparture } from "@/server/actions/admin-bookings";
import type { AdminBookingDepartureOption } from "@/types/admin-bookings";

export interface MoveDepartureFormProps {
  bookingId: string;
  bookingRef: string;
  currentDepartureId: string;
  currentDepartureDate: string;
  departures: AdminBookingDepartureOption[];
  travellerCount: number;
}

const buttonClass =
  "rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50";

export default function MoveDepartureForm({
  bookingId,
  bookingRef,
  currentDepartureId,
  currentDepartureDate,
  departures,
  travellerCount,
}: MoveDepartureFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState("");
  const [reprice, setReprice] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const alternatives = departures.filter(
    (departure) => departure.id !== currentDepartureId
  );
  const selected = alternatives.find((item) => item.id === selectedId) ?? null;
  const insufficientSeats =
    selected !== null && selected.seatsLeft < travellerCount;

  if (alternatives.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        No other open departures are available for this trip.
      </p>
    );
  }

  const handleMove = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setError(null);
    const handle = toast.loading(messages.admin.bookingLoading());
    try {
      const result = await moveBookingDeparture({
        bookingId,
        departureId: selected.id,
        reprice,
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setError(result.error);
        return;
      }
      handle.update(
        messages.admin.bookingMoved(
          bookingRef,
          formatDate(result.data.departureDate)
        ),
        { kind: "success" }
      );
      setDialogOpen(false);
      setSelectedId("");
      setReprice(false);
      router.refresh();
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Field
        label="Move to another departure"
        error={insufficientSeats ? "Not enough seats on that departure" : error}
      >
        <Select
          value={selectedId}
          onChange={(event) => {
            setSelectedId(event.target.value);
            setError(null);
          }}
        >
          <option value="">Choose a departure…</option>
          {alternatives.map((departure) => (
            <option
              key={departure.id}
              value={departure.id}
              disabled={departure.seatsLeft < travellerCount}
            >
              {formatDate(departure.startDate)} ·{" "}
              {departure.seatsLeft === 0
                ? "Sold out"
                : `${departure.seatsLeft} seats left`}
            </option>
          ))}
        </Select>
      </Field>

      <Toggle
        checked={reprice}
        onChange={setReprice}
        label="Re-price booking using the new departure's price"
        description="Off by default — the booking keeps its original price snapshot."
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!selected || insufficientSeats || busy}
          onClick={() => setDialogOpen(true)}
          className={buttonClass}
        >
          Move departure
        </button>
        <span className="text-xs text-slate-500">
          Current: {formatDate(currentDepartureDate)}
        </span>
      </div>

      <ConfirmDialog
        open={dialogOpen}
        title={
          selected
            ? `Move booking to ${formatDate(selected.startDate)}?`
            : "Move booking"
        }
        description={
          selected
            ? `Seats will be swapped from ${formatDate(
                currentDepartureDate
              )} to ${formatDate(selected.startDate)}. ${
                reprice
                  ? "The booking total will be recalculated using the new departure's price."
                  : "The existing price snapshot will be kept."
              }`
            : undefined
        }
        confirmLabel="Move departure"
        cancelLabel="Cancel"
        confirmDisabled={busy || !selected}
        cancelDisabled={busy}
        onConfirm={() => void handleMove()}
        onCancel={() => {
          if (!busy) setDialogOpen(false);
        }}
      />
    </div>
  );
}
