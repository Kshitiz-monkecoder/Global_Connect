"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DataTable, {
  type DataTableAction,
  type DataTableColumn,
} from "@/components/admin/kit/DataTable";
import StatusChip from "@/components/admin/kit/StatusChip";
import { useToast } from "@/components/feedback/ToastProvider";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/messages";
import { setReviewStatus } from "@/server/actions/admin-m15";
import type { AdminReviewRow } from "@/types/admin-m15";

function sentimentFor(rating: number): {
  label: string;
  tone: "success" | "warning" | "danger";
} {
  if (rating >= 4) return { label: "Positive", tone: "success" };
  if (rating === 3) return { label: "Neutral", tone: "warning" };
  return { label: "Negative", tone: "danger" };
}

export default function AdminReviewsTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
}: {
  rows: AdminReviewRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (
    id: string,
    action: "approve" | "hide" | "restore"
  ) => {
    if (busyId) return;
    setBusyId(id);
    const handle = toast.loading(messages.admin.reviewLoading());
    try {
      const result = await setReviewStatus({ id, action });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        return;
      }
      handle.update(
        action === "approve"
          ? messages.admin.reviewApproved()
          : action === "hide"
            ? messages.admin.reviewHidden()
            : messages.admin.reviewRestored(),
        { kind: "success" }
      );
      router.refresh();
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const columns: DataTableColumn<AdminReviewRow>[] = [
    {
      key: "customer",
      header: "Customer",
      cell: (row) => (
        <div className="min-w-[10rem]">
          <p className="truncate font-medium text-slate-900">
            {row.customerName}
          </p>
          <p className="truncate text-xs text-slate-500">
            {row.customerEmail}
          </p>
        </div>
      ),
    },
    {
      key: "trip",
      header: "Trip",
      cell: (row) => (
        <Link
          href={`/admin/trips/${row.tripId}`}
          className="text-sm font-medium text-slate-800 hover:text-brand-dark hover:underline"
        >
          {row.tripTitle}
        </Link>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      cell: (row) => (
        <span className="whitespace-nowrap font-semibold text-slate-900">
          {"★".repeat(row.rating)}
          <span className="text-slate-300">{"★".repeat(5 - row.rating)}</span>{" "}
          <span className="text-xs text-slate-500">{row.rating}/5</span>
        </span>
      ),
    },
    {
      key: "review",
      header: "Review",
      cell: (row) => (
        <div className="max-w-[20rem]">
          {row.title && (
            <p className="truncate text-sm font-semibold text-slate-900">
              {row.title}
            </p>
          )}
          <p className="line-clamp-3 text-xs leading-relaxed text-slate-600" title={row.body}>
            {row.body}
          </p>
        </div>
      ),
    },
    {
      key: "sentiment",
      header: "Sentiment",
      cell: (row) => {
        const sentiment = sentimentFor(row.rating);
        return (
          <StatusChip
            status={sentiment.label}
            label={sentiment.label}
            tone={sentiment.tone}
          />
        );
      },
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusChip status={row.status} />,
    },
    {
      key: "booking",
      header: "Booking",
      cell: (row) => (
        <Link
          href={`/admin/bookings/${row.bookingId}`}
          className="text-xs font-semibold text-slate-700 hover:underline"
        >
          {row.bookingRef}
        </Link>
      ),
    },
    {
      key: "created",
      header: "Created",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
  ];

  const rowActions = (row: AdminReviewRow): DataTableAction[] => {
    const actions: DataTableAction[] = [];
    if (row.status !== "APPROVED") {
      actions.push({
        label: "Approve",
        disabled: busyId !== null,
        onClick: () => void run(row.id, "approve"),
      });
    }
    if (row.status !== "HIDDEN") {
      actions.push({
        label: "Hide",
        disabled: busyId !== null,
        onClick: () => void run(row.id, "hide"),
      });
    }
    if (row.status === "HIDDEN") {
      actions.push({
        label: "Restore",
        disabled: busyId !== null,
        onClick: () => void run(row.id, "restore"),
      });
    }
    actions.push({
      label: "View booking",
      href: `/admin/bookings/${row.bookingId}`,
    });
    return actions;
  };

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      total={total}
      page={page}
      pageSize={pageSize}
      totalPages={totalPages}
      loading={busyId !== null}
      getRowActions={rowActions}
      emptyTitle="No reviews found"
      emptyBody="Try adjusting the filters."
      mobileCard={(row) => (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {row.customerName}
              </p>
              <p className="text-xs text-slate-500">{row.tripTitle}</p>
            </div>
            <StatusChip status={row.status} />
          </div>
          <p className="text-xs text-slate-700">
            {"★".repeat(row.rating)} ({row.rating}/5)
          </p>
          <p className="line-clamp-3 text-xs text-slate-600">{row.body}</p>
        </div>
      )}
    />
  );
}
