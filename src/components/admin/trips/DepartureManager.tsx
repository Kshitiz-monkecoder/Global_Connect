"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmDialog, useConfirm } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import Field from "@/components/admin/kit/Field";
import Select from "@/components/admin/kit/Select";
import StatusChip from "@/components/admin/kit/StatusChip";
import TextInput from "@/components/admin/kit/TextInput";
import type { ActionResult } from "@/lib/action";
import {
  generateDepartureDates,
  maxBulkUntilDate,
  WEEKDAY_OPTIONS,
  type RepeatMode,
} from "@/lib/admin/departures";
import { formatDate, formatMoney } from "@/lib/format";
import { messages } from "@/lib/messages";
import {
  bulkCreateDepartures,
  createDeparture,
  deleteDeparture,
  setDepartureStatus,
  updateDeparture,
} from "@/server/actions/departures";
import type {
  AdminDeparturePriceOverrides,
  AdminDepartureRow,
} from "@/types/admin-trips";

interface ParsedOverrides {
  overrides: AdminDeparturePriceOverrides | null;
  error: string | null;
}

function parseOverride(value: string): {
  value: number | null;
  error: string | null;
} {
  const trimmed = value.trim();
  if (!trimmed) return { value: null, error: null };
  if (!/^\d+$/.test(trimmed)) return { value: null, error: "Enter a whole number" };
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return { value: null, error: "Override must be greater than 0" };
  }
  return { value: parsed, error: null };
}

function buildOverrides(inr: string, jpy: string): ParsedOverrides {
  const inrParsed = parseOverride(inr);
  if (inrParsed.error) return { overrides: null, error: inrParsed.error };
  const jpyParsed = parseOverride(jpy);
  if (jpyParsed.error) return { overrides: null, error: jpyParsed.error };
  const overrides: AdminDeparturePriceOverrides = {};
  if (inrParsed.value !== null) overrides.INR = inrParsed.value;
  if (jpyParsed.value !== null) overrides.JPY = jpyParsed.value;
  return {
    overrides: Object.keys(overrides).length > 0 ? overrides : null,
    error: null,
  };
}

function parsePositiveInt(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return parsed >= 1 && parsed <= 1000 ? parsed : null;
}

function OverridesSummary({
  overrides,
}: {
  overrides: AdminDeparturePriceOverrides | null;
}) {
  if (!overrides) return <span className="text-xs text-slate-400">—</span>;
  return (
    <div className="whitespace-nowrap text-xs">
      {overrides.INR !== undefined && (
        <p className="font-semibold text-slate-800">
          {formatMoney(overrides.INR, "INR")}
        </p>
      )}
      {overrides.JPY !== undefined && (
        <p className={overrides.INR !== undefined ? "text-slate-500" : "font-semibold text-slate-800"}>
          {formatMoney(overrides.JPY, "JPY")}
        </p>
      )}
    </div>
  );
}

function SeatsLeftCell({ departure }: { departure: AdminDepartureRow }) {
  if (departure.seatsLeft === 0) {
    return <StatusChip status="sold_out" label="Sold out" tone="danger" />;
  }
  if (departure.seatsLeft <= 3) {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="text-sm font-semibold text-slate-800">
          {departure.seatsLeft}
        </span>
        <StatusChip status="low_seats" label="Low seats" tone="warning" />
      </div>
    );
  }
  return (
    <span className="text-sm font-semibold text-slate-800">
      {departure.seatsLeft}
    </span>
  );
}

const smallButtonClass =
  "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";
const dangerButtonClass =
  "rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "inline-flex items-center justify-center rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50";

export interface DepartureManagerProps {
  tripId: string;
  departures: AdminDepartureRow[];
  today: string;
}

export default function DepartureManager({
  tripId,
  departures,
  today,
}: DepartureManagerProps) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();

  const [pendingKey, setPendingKey] = useState<string | null>(null);

  // Add single date
  const [addDate, setAddDate] = useState("");
  const [addSeats, setAddSeats] = useState("12");
  const [addInr, setAddInr] = useState("");
  const [addJpy, setAddJpy] = useState("");
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [addError, setAddError] = useState<string | null>(null);

  // Bulk add
  const [bulkStart, setBulkStart] = useState("");
  const [bulkUntil, setBulkUntil] = useState("");
  const [bulkRepeat, setBulkRepeat] = useState<RepeatMode>("weekly");
  const [bulkWeekdays, setBulkWeekdays] = useState<number[]>([1, 3, 5]);
  const [bulkInterval, setBulkInterval] = useState("7");
  const [bulkSeats, setBulkSeats] = useState("12");
  const [bulkInr, setBulkInr] = useState("");
  const [bulkJpy, setBulkJpy] = useState("");
  const [bulkErrors, setBulkErrors] = useState<Record<string, string>>({});
  const [bulkError, setBulkError] = useState<string | null>(null);

  // Edit dialog
  const [editing, setEditing] = useState<AdminDepartureRow | null>(null);
  const [editSeats, setEditSeats] = useState("");
  const [editInr, setEditInr] = useState("");
  const [editJpy, setEditJpy] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const upcoming = departures.filter((departure) => departure.startDate >= today);
  const past = departures.filter((departure) => departure.startDate < today);

  const bulkPreview = useMemo(() => {
    if (!bulkStart || !bulkUntil) {
      return { dates: [] as string[], error: null as string | null };
    }
    if (bulkUntil < bulkStart) {
      return {
        dates: [] as string[],
        error: "End date must be on or after the start date",
      };
    }
    const maxUntil = maxBulkUntilDate(bulkStart);
    if (maxUntil && bulkUntil > maxUntil) {
      return { dates: [], error: "Bulk add can cover at most 12 months" };
    }
    if (bulkStart < today) {
      return { dates: [], error: messages.departures.pastDate() };
    }
    if (bulkRepeat === "weekly" && bulkWeekdays.length === 0) {
      return { dates: [], error: "Pick at least one weekday" };
    }
    let intervalDays: number | null = null;
    if (bulkRepeat === "everyN") {
      intervalDays = parsePositiveInt(bulkInterval);
      if (intervalDays === null) {
        return { dates: [], error: "Enter the number of days between departures" };
      }
    }
    const dates = generateDepartureDates(
      {
        startDate: bulkStart,
        untilDate: bulkUntil,
        repeat: bulkRepeat,
        weekdays: bulkWeekdays,
        intervalDays,
      },
      today
    );
    return {
      dates,
      error:
        dates.length === 0 ? messages.departures.noDates() : null,
    };
  }, [bulkStart, bulkUntil, bulkRepeat, bulkWeekdays, bulkInterval, today]);

  const runAction = async <T,>(
    key: string,
    action: () => Promise<ActionResult<T>>,
    successMessage: (data: T) => string,
    onSuccess?: (data: T) => void
  ): Promise<ActionResult<T> | null> => {
    if (pendingKey) return null;
    setPendingKey(key);
    const handle = toast.loading(messages.departures.loading());
    try {
      const result = await action();
      if (result.ok) {
        handle.update(successMessage(result.data), { kind: "success" });
        onSuccess?.(result.data);
        router.refresh();
      } else {
        handle.update(result.error, { kind: "error" });
      }
      return result;
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
      return null;
    } finally {
      setPendingKey(null);
    }
  };

  const handleAdd = async () => {
    setAddError(null);
    setAddErrors({});
    if (!addDate) {
      setAddError("Choose a departure date.");
      return;
    }
    if (addDate < today) {
      setAddError(messages.departures.pastDate());
      return;
    }
    const seats = parsePositiveInt(addSeats);
    if (seats === null) {
      setAddError("Enter a whole number of seats between 1 and 1000.");
      return;
    }
    const { overrides, error } = buildOverrides(addInr, addJpy);
    if (error) {
      setAddError(error);
      return;
    }

    const result = await runAction(
      "add",
      () =>
        createDeparture({
          tripId,
          startDate: addDate,
          seatsTotal: seats,
          priceOverrides: overrides,
        }),
      () => messages.departures.created()
    );
    if (result?.ok) {
      setAddDate("");
      setAddInr("");
      setAddJpy("");
      setAddError(null);
    } else if (result && !result.ok) {
      setAddError(result.error);
      setAddErrors(result.fieldErrors ?? {});
    }
  };

  const handleBulkAdd = async () => {
    setBulkError(null);
    setBulkErrors({});
    if (!bulkStart || !bulkUntil) {
      setBulkError("Choose a start date and an end date.");
      return;
    }
    if (bulkPreview.error) {
      setBulkError(bulkPreview.error);
      return;
    }
    const seats = parsePositiveInt(bulkSeats);
    if (seats === null) {
      setBulkError("Enter a whole number of seats between 1 and 1000.");
      return;
    }
    const { overrides, error } = buildOverrides(bulkInr, bulkJpy);
    if (error) {
      setBulkError(error);
      return;
    }
    const intervalDays =
      bulkRepeat === "everyN" ? parsePositiveInt(bulkInterval) : null;

    const result = await runAction(
      "bulk",
      () =>
        bulkCreateDepartures({
          tripId,
          startDate: bulkStart,
          untilDate: bulkUntil,
          repeat: bulkRepeat,
          weekdays: bulkWeekdays,
          intervalDays,
          seatsTotal: seats,
          priceOverrides: overrides,
        }),
      (data) =>
        data.created > 0
          ? messages.departures.bulkCreated(data.created)
          : messages.departures.bulkNone()
    );
    if (result?.ok) {
      setBulkStart("");
      setBulkUntil("");
      setBulkInr("");
      setBulkJpy("");
      setBulkError(null);
    } else if (result && !result.ok) {
      setBulkError(result.error);
      setBulkErrors(result.fieldErrors ?? {});
    }
  };

  const openEdit = (departure: AdminDepartureRow) => {
    setEditing(departure);
    setEditSeats(String(departure.seatsTotal));
    setEditInr(
      departure.priceOverrides?.INR !== undefined
        ? String(departure.priceOverrides.INR)
        : ""
    );
    setEditJpy(
      departure.priceOverrides?.JPY !== undefined
        ? String(departure.priceOverrides.JPY)
        : ""
    );
    setEditError(null);
  };

  const editSeatsNumber = parsePositiveInt(editSeats);
  const editBelowBooked =
    editing !== null &&
    editSeatsNumber !== null &&
    editSeatsNumber < editing.seatsBooked;

  const handleEditSave = async () => {
    if (!editing) return;
    setEditError(null);
    if (editSeatsNumber === null) {
      setEditError("Enter a whole number of seats between 1 and 1000.");
      return;
    }
    if (editBelowBooked) {
      setEditError(messages.departures.belowBooked(editing.seatsBooked));
      return;
    }
    const { overrides, error } = buildOverrides(editInr, editJpy);
    if (error) {
      setEditError(error);
      return;
    }
    const result = await runAction(
      "edit",
      () =>
        updateDeparture({
          id: editing.id,
          seatsTotal: editSeatsNumber,
          priceOverrides: overrides,
        }),
      () => messages.departures.updated()
    );
    if (result?.ok) {
      setEditing(null);
    } else if (result && !result.ok) {
      setEditError(
        result.fieldErrors?.seatsTotal ?? result.error
      );
    }
  };

  const handleToggleStatus = async (departure: AdminDepartureRow) => {
    const nextStatus = departure.status === "OPEN" ? "CLOSED" : "OPEN";
    await runAction(
      `status-${departure.id}`,
      () => setDepartureStatus({ id: departure.id, status: nextStatus }),
      () =>
        nextStatus === "OPEN"
          ? messages.departures.opened()
          : messages.departures.closed()
    );
  };

  const handleDelete = async (departure: AdminDepartureRow) => {
    const confirmed = await confirm({
      title: `Delete departure on ${formatDate(departure.startDate)}?`,
      description:
        "This removes the date from the trip page. This cannot be undone.",
      confirmLabel: "Delete departure",
      tone: "danger",
    });
    if (!confirmed) return;
    await runAction(
      `delete-${departure.id}`,
      () => deleteDeparture(departure.id),
      () => messages.departures.deleted()
    );
  };

  const toggleWeekday = (weekday: number) => {
    setBulkWeekdays((previous) =>
      previous.includes(weekday)
        ? previous.filter((value) => value !== weekday)
        : [...previous, weekday].sort((a, b) => a - b)
    );
  };

  const renderActions = (departure: AdminDepartureRow) => {
    const deleting = pendingKey === `delete-${departure.id}`;
    const toggling = pendingKey === `status-${departure.id}`;
    const deletable =
      departure.seatsBooked === 0 && departure.bookingsCount === 0;
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          disabled={pendingKey !== null}
          onClick={() => openEdit(departure)}
          className={smallButtonClass}
        >
          Edit
        </button>
        <button
          type="button"
          disabled={pendingKey !== null}
          onClick={() => void handleToggleStatus(departure)}
          className={smallButtonClass}
        >
          {toggling
            ? messages.departures.loading()
            : departure.status === "OPEN"
              ? "Close sales"
              : "Open sales"}
        </button>
        <Link
          href={`/admin/bookings?departure=${departure.id}`}
          className={smallButtonClass}
        >
          View bookings
        </Link>
        {deletable ? (
          <button
            type="button"
            disabled={pendingKey !== null}
            onClick={() => void handleDelete(departure)}
            className={dangerButtonClass}
          >
            {deleting ? messages.departures.loading() : "Delete"}
          </button>
        ) : (
          <span
            title={messages.departures.hasBookings()}
            className="text-[11px] text-slate-400"
          >
            Close sales instead
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className="flex flex-col gap-5"
      onKeyDown={(event) => {
        if (
          event.key === "Enter" &&
          (event.target as HTMLElement).tagName === "INPUT"
        ) {
          event.preventDefault();
        }
      }}
    >
      {/* Upcoming departures */}
      {upcoming.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No upcoming departures yet. Add a date below.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Seats total</th>
                  <th className="px-4 py-3 font-semibold">Booked</th>
                  <th className="px-4 py-3 font-semibold">Left</th>
                  <th className="px-4 py-3 font-semibold">Price override</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upcoming.map((departure) => (
                  <tr key={departure.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                      {formatDate(departure.startDate)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {departure.seatsTotal}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {departure.seatsBooked}
                    </td>
                    <td className="px-4 py-3">
                      <SeatsLeftCell departure={departure} />
                    </td>
                    <td className="px-4 py-3">
                      <OverridesSummary overrides={departure.priceOverrides} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={departure.status} />
                    </td>
                    <td className="px-4 py-3">
                      {renderActions(departure)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col divide-y divide-slate-100 md:hidden">
            {upcoming.map((departure) => (
              <li key={departure.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {formatDate(departure.startDate)}
                  </p>
                  <StatusChip status={departure.status} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <p>Seats total: {departure.seatsTotal}</p>
                  <p>Booked: {departure.seatsBooked}</p>
                  <div className="flex items-center gap-2">
                    <span>Left:</span>
                    <SeatsLeftCell departure={departure} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span>Override:</span>
                    <OverridesSummary overrides={departure.priceOverrides} />
                  </div>
                </div>
                {renderActions(departure)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Add / bulk forms */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <h3 className="text-sm font-bold text-slate-800">Add a departure</h3>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Start date" required error={addErrors.startDate}>
              <TextInput
                type="date"
                min={today}
                value={addDate}
                onChange={(event) => setAddDate(event.target.value)}
                invalid={Boolean(addErrors.startDate)}
              />
            </Field>
            <Field label="Seats total" required error={addErrors.seatsTotal}>
              <TextInput
                type="number"
                min={1}
                max={1000}
                value={addSeats}
                onChange={(event) => setAddSeats(event.target.value)}
                invalid={Boolean(addErrors.seatsTotal)}
              />
            </Field>
            <Field
              label="INR override (optional)"
              hint="Leave blank to use the trip price."
              error={addErrors["priceOverrides.INR"]}
            >
              <TextInput
                type="number"
                min={1}
                value={addInr}
                onChange={(event) => setAddInr(event.target.value)}
                placeholder="₹"
              />
            </Field>
            <Field
              label="JPY override (optional)"
              hint="Leave blank to use the trip price."
              error={addErrors["priceOverrides.JPY"]}
            >
              <TextInput
                type="number"
                min={1}
                value={addJpy}
                onChange={(event) => setAddJpy(event.target.value)}
                placeholder="¥"
              />
            </Field>
          </div>
          {addError && (
            <p role="alert" className="mt-3 text-xs font-medium text-red-600">
              {addError}
            </p>
          )}
          <div className="mt-4">
            <button
              type="button"
              disabled={pendingKey !== null}
              onClick={() => void handleAdd()}
              className={primaryButtonClass}
            >
              {pendingKey === "add" ? messages.departures.loading() : "Add departure"}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <h3 className="text-sm font-bold text-slate-800">
            Bulk add departures
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Start date" required error={bulkErrors.startDate}>
              <TextInput
                type="date"
                min={today}
                value={bulkStart}
                onChange={(event) => setBulkStart(event.target.value)}
                invalid={Boolean(bulkErrors.startDate)}
              />
            </Field>
            <Field
              label="Until date"
              required
              hint={
                bulkStart
                  ? `Max ${maxBulkUntilDate(bulkStart) ?? "12 months"}`
                  : "At most 12 months from the start date."
              }
              error={bulkErrors.untilDate}
            >
              <TextInput
                type="date"
                min={bulkStart || today}
                value={bulkUntil}
                onChange={(event) => setBulkUntil(event.target.value)}
                invalid={Boolean(bulkErrors.untilDate)}
              />
            </Field>
            <Field label="Repeat" required error={bulkErrors.repeat}>
              <Select
                value={bulkRepeat}
                onChange={(event) =>
                  setBulkRepeat(event.target.value as RepeatMode)
                }
              >
                <option value="weekly">Weekly on chosen weekdays</option>
                <option value="everyN">Every N days</option>
                <option value="monthly">Monthly on the same date</option>
              </Select>
            </Field>
            <Field label="Seats total" required error={bulkErrors.seatsTotal}>
              <TextInput
                type="number"
                min={1}
                max={1000}
                value={bulkSeats}
                onChange={(event) => setBulkSeats(event.target.value)}
                invalid={Boolean(bulkErrors.seatsTotal)}
              />
            </Field>
          </div>

          {bulkRepeat === "weekly" && (
            <Field
              label="Weekdays"
              required
              error={bulkErrors.weekdays}
              className="mt-3"
            >
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_OPTIONS.map((option) => {
                  const active = bulkWeekdays.includes(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleWeekday(option.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-brand-dark/20 bg-brand-dark/10 text-brand-dark"
                          : "border-slate-200 bg-white text-slate-600 hover:border-brand-dark/20 hover:text-brand-dark"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </Field>
          )}

          {bulkRepeat === "everyN" && (
            <Field
              label="Every N days"
              required
              error={bulkErrors.intervalDays}
              className="mt-3 sm:max-w-[12rem]"
            >
              <TextInput
                type="number"
                min={1}
                max={365}
                value={bulkInterval}
                onChange={(event) => setBulkInterval(event.target.value)}
                invalid={Boolean(bulkErrors.intervalDays)}
              />
            </Field>
          )}

          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="INR override (optional)"
              error={bulkErrors["priceOverrides.INR"]}
            >
              <TextInput
                type="number"
                min={1}
                value={bulkInr}
                onChange={(event) => setBulkInr(event.target.value)}
                placeholder="₹"
              />
            </Field>
            <Field
              label="JPY override (optional)"
              error={bulkErrors["priceOverrides.JPY"]}
            >
              <TextInput
                type="number"
                min={1}
                value={bulkJpy}
                onChange={(event) => setBulkJpy(event.target.value)}
                placeholder="¥"
              />
            </Field>
          </div>

          <div className="mt-3 min-h-[1.25rem]">
            {bulkPreview.error ? (
              <p role="alert" className="text-xs font-medium text-red-600">
                {bulkPreview.error}
              </p>
            ) : bulkPreview.dates.length > 0 ? (
              <p className="text-xs font-semibold text-slate-700">
                This will create {bulkPreview.dates.length}{" "}
                {bulkPreview.dates.length === 1 ? "departure" : "departures"}
              </p>
            ) : null}
          </div>
          {bulkError && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {bulkError}
            </p>
          )}

          <div className="mt-3">
            <button
              type="button"
              disabled={
                pendingKey !== null ||
                bulkPreview.dates.length === 0 ||
                Boolean(bulkPreview.error)
              }
              onClick={() => void handleBulkAdd()}
              className={primaryButtonClass}
            >
              {pendingKey === "bulk"
                ? messages.departures.loading()
                : bulkPreview.dates.length > 0
                  ? `Create ${bulkPreview.dates.length} ${
                      bulkPreview.dates.length === 1 ? "departure" : "departures"
                    }`
                  : "Create departures"}
            </button>
          </div>
        </div>
      </div>

      {/* Past departures */}
      {past.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-slate-700">
            Past departures ({past.length})
          </summary>
          <ul className="flex flex-col divide-y divide-slate-100 border-t border-slate-100">
            {past.map((departure) => (
              <li
                key={departure.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
              >
                <span className="font-medium text-slate-800">
                  {formatDate(departure.startDate)}
                </span>
                <span className="text-xs text-slate-500">
                  {departure.seatsBooked}/{departure.seatsTotal} booked
                </span>
                <StatusChip status={departure.status} />
                <Link
                  href={`/admin/bookings?departure=${departure.id}`}
                  className={smallButtonClass}
                >
                  View bookings
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}

      <ConfirmDialog
        open={editing !== null}
        title={
          editing
            ? `Edit departure · ${formatDate(editing.startDate)}`
            : "Edit departure"
        }
        description={messages.departures.existingBookingsNote()}
        confirmLabel="Save departure"
        cancelLabel="Cancel"
        confirmDisabled={
          pendingKey !== null ||
          editSeatsNumber === null ||
          editBelowBooked
        }
        cancelDisabled={pendingKey !== null}
        onConfirm={() => void handleEditSave()}
        onCancel={() => {
          if (pendingKey === null) setEditing(null);
        }}
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Seats total"
              required
              error={
                editBelowBooked && editing
                  ? messages.departures.belowBooked(editing.seatsBooked)
                  : undefined
              }
              hint={
                editing
                  ? `${editing.seatsBooked} already booked · ${editing.seatsLeft} left`
                  : undefined
              }
            >
              <TextInput
                type="number"
                min={1}
                max={1000}
                value={editSeats}
                onChange={(event) => setEditSeats(event.target.value)}
                invalid={editBelowBooked}
              />
            </Field>
            <div className="flex flex-col justify-end text-xs text-slate-500">
              <p>{editing?.bookingsCount ?? 0} booking(s) on this date</p>
            </div>
            <Field label="INR override (optional)">
              <TextInput
                type="number"
                min={1}
                value={editInr}
                onChange={(event) => setEditInr(event.target.value)}
                placeholder="₹"
              />
            </Field>
            <Field label="JPY override (optional)">
              <TextInput
                type="number"
                min={1}
                value={editJpy}
                onChange={(event) => setEditJpy(event.target.value)}
                placeholder="¥"
              />
            </Field>
          </div>
          {editError && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {editError}
            </p>
          )}
        </div>
      </ConfirmDialog>
    </div>
  );
}
