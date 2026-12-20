"use client";

import DataTable, { type DataTableColumn } from "@/components/admin/kit/DataTable";
import { formatDateTime } from "@/lib/format";
import type { NewsletterSubscriberRow } from "@/types/admin-m15";

export default function NewsletterTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
}: {
  rows: NewsletterSubscriberRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}) {
  const columns: DataTableColumn<NewsletterSubscriberRow>[] = [
    {
      key: "email",
      header: "Email",
      cell: (row) => (
        <span className="font-medium text-slate-900">{row.email}</span>
      ),
    },
    {
      key: "created",
      header: "Subscribed",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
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
      emptyTitle="No subscribers yet"
      emptyBody="Newsletter signups from the footer and contact page appear here."
    />
  );
}
