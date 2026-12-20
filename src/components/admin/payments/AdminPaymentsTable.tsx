"use client";

import Link from "next/link";
import DataTable, {
  type DataTableAction,
  type DataTableColumn,
} from "@/components/admin/kit/DataTable";
import StatusChip from "@/components/admin/kit/StatusChip";
import {
  PAYMENT_KIND_OPTIONS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/admin/payments";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { AdminPaymentListRow } from "@/types/admin-payments";

const KIND_LABELS = Object.fromEntries(
  PAYMENT_KIND_OPTIONS.map((option) => [option.value, option.label])
) as Record<AdminPaymentListRow["kind"], string>;

export interface AdminPaymentsTableProps {
  rows: AdminPaymentListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function AdminPaymentsTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
}: AdminPaymentsTableProps) {
  const columns: DataTableColumn<AdminPaymentListRow>[] = [
    {
      key: "date",
      header: "Date",
      cell: (row) => (
        <span className="whitespace-nowrap text-sm text-slate-700">
          {formatDateTime(row.paidAt)}
        </span>
      ),
    },
    {
      key: "booking",
      header: "Booking / Customer",
      cell: (row) => (
        <div className="min-w-[12rem]">
          <Link
            href={`/admin/bookings/${row.bookingId}`}
            className="font-semibold text-slate-900 hover:text-brand-dark hover:underline"
          >
            {row.bookingRef}
          </Link>
          <p className="truncate text-xs text-slate-600">{row.customerName}</p>
          <p className="truncate text-xs text-slate-400">
            {row.customerEmail}
          </p>
        </div>
      ),
    },
    {
      key: "kind",
      header: "Kind",
      cell: (row) => (
        <StatusChip
          status={row.kind === "PAYMENT" ? "paid" : "refunded"}
          label={KIND_LABELS[row.kind]}
          tone={row.kind === "REFUND" ? "danger" : "success"}
        />
      ),
    },
    {
      key: "method",
      header: "Method",
      cell: (row) => (
        <span className="whitespace-nowrap text-sm text-slate-700">
          {PAYMENT_METHOD_LABELS[row.method]}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      cell: (row) => (
        <span
          className={`whitespace-nowrap font-semibold ${
            row.kind === "REFUND" ? "text-red-600" : "text-slate-900"
          }`}
        >
          {row.kind === "REFUND" ? "−" : ""}
          {formatMoney(row.amount, row.currency)}
        </span>
      ),
    },
    {
      key: "reference",
      header: "Reference / Note",
      cell: (row) => (
        <div className="max-w-[14rem] text-xs text-slate-500">
          <p className="truncate text-slate-700">{row.reference ?? "—"}</p>
          {row.note && <p className="truncate">{row.note}</p>}
        </div>
      ),
    },
    {
      key: "recordedBy",
      header: "Recorded by",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {row.recordedBy.fullName ?? row.recordedBy.email ?? "Admin"}
        </span>
      ),
    },
  ];

  const rowActions = (row: AdminPaymentListRow): DataTableAction[] => [
    {
      label: "View receipt",
      href: `/admin/payments/${row.id}/receipt`,
      external: true,
    },
    { label: "View booking", href: `/admin/bookings/${row.bookingId}` },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      total={total}
      page={page}
      pageSize={pageSize}
      totalPages={totalPages}
      getRowActions={rowActions}
      emptyTitle="No payments found"
      emptyBody="Try adjusting the filters or record a payment."
      mobileCard={(row) => (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Link
                href={`/admin/bookings/${row.bookingId}`}
                className="text-sm font-semibold text-slate-900"
              >
                {row.bookingRef}
              </Link>
              <p className="text-xs text-slate-500">{row.customerName}</p>
            </div>
            <StatusChip
              status={row.kind === "PAYMENT" ? "paid" : "refunded"}
              label={KIND_LABELS[row.kind]}
              tone={row.kind === "REFUND" ? "danger" : "success"}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {PAYMENT_METHOD_LABELS[row.method]} · {formatDateTime(row.paidAt)}
            </span>
            <span className="font-semibold text-slate-900">
              {row.kind === "REFUND" ? "−" : ""}
              {formatMoney(row.amount, row.currency)}
            </span>
          </div>
        </div>
      )}
    />
  );
}
