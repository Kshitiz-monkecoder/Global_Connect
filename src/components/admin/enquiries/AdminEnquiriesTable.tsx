"use client";

import { useSearchParams } from "next/navigation";
import DataTable, {
  type DataTableAction,
  type DataTableColumn,
} from "@/components/admin/kit/DataTable";
import StatusChip from "@/components/admin/kit/StatusChip";
import { formatDateTime } from "@/lib/format";
import type { AdminEnquiryRow } from "@/types/admin-m15";

const SOURCE_LABELS: Record<AdminEnquiryRow["source"], string> = {
  CONTACT: "Contact",
  TRIP: "Trip",
  PLAN: "Plan your trip",
};

export default function AdminEnquiriesTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
}: {
  rows: AdminEnquiryRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}) {
  const searchParams = useSearchParams();

  const detailHref = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("enquiry", id);
    return `/admin/enquiries?${params.toString()}`;
  };

  const columns: DataTableColumn<AdminEnquiryRow>[] = [
    {
      key: "ref",
      header: "Enquiry",
      cell: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-semibold text-slate-900">
            {row.ref ?? "—"}
          </p>
          <p className="text-xs text-slate-500">
            {formatDateTime(row.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => (
        <div className="min-w-[11rem]">
          <p className="truncate font-medium text-slate-900">{row.name}</p>
          <p className="truncate text-xs text-slate-500">{row.email}</p>
          {row.phone && (
            <p className="truncate text-xs text-slate-400">{row.phone}</p>
          )}
        </div>
      ),
    },
    {
      key: "source",
      header: "Source",
      cell: (row) => (
        <span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          {SOURCE_LABELS[row.source]}
        </span>
      ),
    },
    {
      key: "message",
      header: "Message",
      cell: (row) => (
        <p className="max-w-[18rem] truncate text-xs text-slate-600" title={row.messagePreview}>
          {row.messagePreview}
        </p>
      ),
    },
    {
      key: "trip",
      header: "Trip",
      cell: (row) => (
        <span className="text-xs text-slate-600">
          {row.tripTitle ?? "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusChip
          status={row.status}
          label={
            row.status === "NEW"
              ? "New"
              : row.status === "IN_PROGRESS"
                ? "In progress"
                : "Resolved"
          }
        />
      ),
    },
  ];

  const rowActions = (row: AdminEnquiryRow): DataTableAction[] => {
    const actions: DataTableAction[] = [
      { label: "Open enquiry", href: detailHref(row.id) },
    ];
    if (row.tripId) {
      actions.push({
        label: "View trip",
        href: `/admin/trips/${row.tripId}`,
      });
    }
    if (row.userId) {
      actions.push({
        label: "View user",
        href: `/admin/users?user=${row.userId}`,
      });
    }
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
      getRowActions={rowActions}
      emptyTitle="No enquiries found"
      emptyBody="Try adjusting the filters."
      mobileCard={(row) => (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {row.ref ?? row.name}
              </p>
              <p className="text-xs text-slate-500">{row.email}</p>
            </div>
            <StatusChip
              status={row.status}
              label={
                row.status === "NEW"
                  ? "New"
                  : row.status === "IN_PROGRESS"
                    ? "In progress"
                    : "Resolved"
              }
            />
          </div>
          <p className="text-xs text-slate-600">{row.messagePreview}</p>
          <a
            href={detailHref(row.id)}
            className="text-xs font-semibold text-brand-gold-dark"
          >
            Open enquiry
          </a>
        </div>
      )}
    />
  );
}
