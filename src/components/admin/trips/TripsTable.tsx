"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DataTable, {
  type DataTableAction,
  type DataTableColumn,
} from "@/components/admin/kit/DataTable";
import StatusChip from "@/components/admin/kit/StatusChip";
import { useConfirm } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import type { ActionResult } from "@/lib/action";
import { formatDate, formatMoney } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import {
  archiveTrip,
  bulkSetStatus,
  deleteTrip,
  duplicateTrip,
  publishTrip,
  unpublishTrip,
} from "@/server/actions/trips";
import type { AdminTripListRow } from "@/types/admin-trips";

const Star = getIcon("Star");

export interface TripsTableProps {
  rows: AdminTripListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sort: { key: string; direction: "asc" | "desc" };
}

const bulkButtonClass =
  "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

export default function TripsTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
  sort,
}: TripsTableProps) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const toggleOne = (id: string) => {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id]
    );
  };

  const allSelected =
    rows.length > 0 && rows.every((row) => selected.includes(row.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelected((previous) =>
        previous.filter((id) => !rows.some((row) => row.id === id))
      );
    } else {
      setSelected((previous) =>
        Array.from(new Set([...previous, ...rows.map((row) => row.id)]))
      );
    }
  };

  const runAction = async <T,>(
    action: () => Promise<ActionResult<T>>,
    successMessage: (data: T) => string,
    onSuccess?: (data: T) => void
  ) => {
    if (busy) return;
    setBusy(true);
    const handle = toast.loading(messages.trips.loading());
    try {
      const result = await action();
      if (result.ok) {
        handle.update(successMessage(result.data), { kind: "success" });
        onSuccess?.(result.data);
        router.refresh();
      } else {
        handle.update(result.error, { kind: "error" });
      }
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleBulk = async (status: "PUBLISHED" | "DRAFT" | "ARCHIVED") => {
    if (selected.length === 0) return;
    const label =
      status === "PUBLISHED"
        ? "Publish"
        : status === "ARCHIVED"
          ? "Archive"
          : "Move to drafts";
    const confirmed = await confirm({
      title: `${label} ${selected.length} ${selected.length === 1 ? "trip" : "trips"}?`,
      description:
        status === "PUBLISHED"
          ? "Only trips that pass the publish checklist will be published."
          : status === "ARCHIVED"
            ? "Archived trips are hidden from the public site. Existing bookings are kept."
            : "Unpublished trips move back to drafts and are hidden from the public site.",
      confirmLabel: label,
      tone: status === "ARCHIVED" ? "danger" : "default",
    });
    if (!confirmed) return;

    await runAction(
      () => bulkSetStatus({ ids: selected, status }),
      () =>
        status === "PUBLISHED"
          ? messages.trips.published()
          : status === "ARCHIVED"
            ? messages.trips.archived()
            : messages.trips.movedToDrafts(),
      () => setSelected([])
    );
  };

  const confirmStatusAction = async (
    row: AdminTripListRow,
    mode: "publish" | "unpublish" | "archive" | "delete"
  ) => {
    if (mode === "publish") {
      await runAction(
        () => publishTrip(row.id),
        () => messages.trips.published()
      );
      return;
    }
    if (mode === "unpublish") {
      const confirmed = await confirm({
        title: `Move ${row.title} to drafts?`,
        description:
          "The trip will be hidden from the public site until it is published again.",
        confirmLabel: "Move to drafts",
      });
      if (!confirmed) return;
      await runAction(
        () => unpublishTrip(row.id),
        () => messages.trips.movedToDrafts()
      );
      return;
    }
    if (mode === "archive") {
      const confirmed = await confirm({
        title: `Archive ${row.title}?`,
        description:
          "This hides the trip from the public site. Existing bookings are kept.",
        confirmLabel: "Archive trip",
        tone: "danger",
      });
      if (!confirmed) return;
      await runAction(
        () => archiveTrip(row.id),
        () => messages.trips.archived()
      );
      return;
    }
    const confirmed = await confirm({
      title: `Delete ${row.title}?`,
      description: "This permanently deletes the trip. This cannot be undone.",
      confirmLabel: "Delete trip",
      tone: "danger",
    });
    if (!confirmed) return;
    await runAction(
      () => deleteTrip(row.id),
      () => messages.trips.deleted()
    );
  };

  const runDuplicate = async (row: AdminTripListRow) => {
    await runAction(
      () => duplicateTrip(row.id),
      () => messages.trips.duplicated()
    );
  };

  const rowActions = (row: AdminTripListRow): DataTableAction[] => {
    const actions: DataTableAction[] = [
      { label: "Edit", href: `/admin/trips/${row.id}` },
      {
        label: "Preview",
        href: `/tours/${row.slug}?preview=1`,
        external: true,
      },
    ];

    if (row.status === "DRAFT") {
      actions.push({
        label: "Publish",
        disabled: busy,
        onClick: () => void confirmStatusAction(row, "publish"),
      });
    } else {
      actions.push({
        label: row.status === "ARCHIVED" ? "Restore to drafts" : "Unpublish",
        disabled: busy,
        onClick: () => void confirmStatusAction(row, "unpublish"),
      });
    }

    actions.push({
      label: "Duplicate",
      disabled: busy,
      onClick: () => void runDuplicate(row),
    });

    if (row.status !== "ARCHIVED") {
      actions.push({
        label: "Archive",
        disabled: busy,
        onClick: () => void confirmStatusAction(row, "archive"),
      });
    }

    if (row.bookingsCount === 0) {
      actions.push({
        label: "Delete",
        tone: "danger",
        disabled: busy,
        onClick: () => void confirmStatusAction(row, "delete"),
      });
    }

    return actions;
  };

  const columns: DataTableColumn<AdminTripListRow>[] = [
    {
      key: "select",
      header: (
        <input
          type="checkbox"
          checked={allSelected}
          onChange={toggleAll}
          aria-label="Select all trips on this page"
          className="h-4 w-4 rounded border-slate-300 accent-brand-dark"
        />
      ),
      cell: (row) => (
        <input
          type="checkbox"
          checked={selected.includes(row.id)}
          onChange={() => toggleOne(row.id)}
          aria-label={`Select ${row.title}`}
          className="h-4 w-4 rounded border-slate-300 accent-brand-dark"
        />
      ),
      className: "w-10",
      headerClassName: "w-10 px-4",
    },
    {
      key: "title",
      header: "Trip",
      sortable: true,
      cell: (row) => (
        <div className="flex min-w-[15rem] items-center gap-3">
          {row.heroImage ? (
            <Image
              src={row.heroImage}
              alt=""
              width={56}
              height={42}
              className="h-[42px] w-14 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <span className="flex h-[42px] w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-semibold text-slate-400">
              No image
            </span>
          )}
          <div className="min-w-0">
            <Link
              href={`/admin/trips/${row.id}`}
              className="block truncate font-semibold text-slate-900 hover:text-brand-dark hover:underline"
            >
              {row.title}
            </Link>
            <p className="truncate text-xs text-slate-500">
              {row.route || row.slug}
            </p>
            <p className="truncate text-[11px] text-slate-400">{row.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: "country",
      header: "Country",
      cell: (row) => (
        <span className="whitespace-nowrap text-slate-700">{row.countryName}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row) => <StatusChip status={row.status} />,
    },
    {
      key: "price",
      header: "Price (INR / JPY)",
      cell: (row) => (
        <div className="whitespace-nowrap text-xs">
          <p className="font-semibold text-slate-800">
            {row.prices.INR.adult > 0
              ? formatMoney(row.prices.INR.adult, "INR")
              : "—"}
          </p>
          <p className="text-slate-500">
            {row.prices.JPY.adult > 0
              ? formatMoney(row.prices.JPY.adult, "JPY")
              : "—"}
          </p>
        </div>
      ),
    },
    {
      key: "departure",
      header: "Next departure",
      cell: (row) =>
        row.nextDeparture ? (
          <div className="whitespace-nowrap text-xs">
            <p className="font-medium text-slate-700">
              {formatDate(row.nextDeparture.startDate)}
            </p>
            <p className="text-slate-500">
              {row.nextDeparture.seatsLeft === 0
                ? "Sold out"
                : `${row.nextDeparture.seatsLeft} seats left`}
            </p>
          </div>
        ) : (
          <span className="whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
            No open dates
          </span>
        ),
    },
    {
      key: "bookings",
      header: "Bookings",
      align: "center",
      cell: (row) => (
        <span className="inline-flex min-w-8 justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
          {row.bookingsCount}
        </span>
      ),
    },
    {
      key: "featured",
      header: "Featured",
      align: "center",
      cell: (row) => (
        <span
          title={row.featured ? "Featured" : "Not featured"}
          aria-label={row.featured ? "Featured" : "Not featured"}
          className="inline-flex"
        >
          <Star
            size={16}
            className={
              row.featured
                ? "fill-brand-gold text-brand-gold"
                : "text-slate-300"
            }
          />
        </span>
      ),
    },
    {
      key: "updated",
      header: "Updated",
      sortable: true,
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDate(row.updatedAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">
              {selected.length}
            </span>{" "}
            selected
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBulk("PUBLISHED")}
              className={bulkButtonClass}
            >
              Publish
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBulk("DRAFT")}
              className={bulkButtonClass}
            >
              Unpublish
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBulk("ARCHIVED")}
              className={bulkButtonClass}
            >
              Archive
            </button>
            <button
              type="button"
              onClick={() => setSelected([])}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        total={total}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        sort={sort}
        loading={busy}
        getRowActions={rowActions}
        emptyTitle="No trips found"
        emptyBody="Try adjusting the filters, or create your first trip."
        emptyAction={
          <Link
            href="/admin/trips/new"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
          >
            Add new trip
          </Link>
        }
        mobileCard={(row) => (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selected.includes(row.id)}
                onChange={() => toggleOne(row.id)}
                aria-label={`Select ${row.title}`}
                className="mt-1 h-4 w-4 rounded border-slate-300 accent-brand-dark"
              />
              {row.heroImage ? (
                <Image
                  src={row.heroImage}
                  alt=""
                  width={56}
                  height={42}
                  className="h-[42px] w-14 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <span className="flex h-[42px] w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-semibold text-slate-400">
                  No image
                </span>
              )}
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/trips/${row.id}`}
                  className="block truncate text-sm font-semibold text-slate-900"
                >
                  {row.title}
                </Link>
                <p className="truncate text-xs text-slate-500">
                  {row.countryName} · {row.route || row.slug}
                </p>
              </div>
              <StatusChip status={row.status} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
              <p>
                INR:{" "}
                {row.prices.INR.adult > 0
                  ? formatMoney(row.prices.INR.adult, "INR")
                  : "—"}
              </p>
              <p>
                JPY:{" "}
                {row.prices.JPY.adult > 0
                  ? formatMoney(row.prices.JPY.adult, "JPY")
                  : "—"}
              </p>
              <p>
                Next:{" "}
                {row.nextDeparture
                  ? formatDate(row.nextDeparture.startDate)
                  : "No open dates"}
              </p>
              <p>Bookings: {row.bookingsCount}</p>
            </div>
          </div>
        )}
      />
    </div>
  );
}
