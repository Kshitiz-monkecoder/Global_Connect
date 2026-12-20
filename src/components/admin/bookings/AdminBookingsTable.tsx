"use client";

import Image from "next/image";
import Link from "next/link";
import DataTable, {
  type DataTableAction,
  type DataTableColumn,
} from "@/components/admin/kit/DataTable";
import StatusChip from "@/components/admin/kit/StatusChip";
import UserAvatar from "@/components/auth/UserAvatar";
import { formatDate, formatMoney } from "@/lib/format";
import type { AdminBookingListRow } from "@/types/admin-bookings";

export interface AdminBookingsTableProps {
  rows: AdminBookingListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sort: { key: string; direction: "asc" | "desc" };
}

export default function AdminBookingsTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
  sort,
}: AdminBookingsTableProps) {
  const rowActions = (row: AdminBookingListRow): DataTableAction[] => [
    { label: "View booking", href: `/admin/bookings/${row.id}` },
    {
      label: "Client view",
      href: `/bookings/${row.ref}`,
      external: true,
    },
  ];

  const columns: DataTableColumn<AdminBookingListRow>[] = [
    {
      key: "ref",
      header: "Booking",
      sortable: true,
      cell: (row) => (
        <div className="whitespace-nowrap">
          <Link
            href={`/admin/bookings/${row.id}`}
            className="font-semibold text-slate-900 hover:text-brand-dark hover:underline"
          >
            {row.ref}
          </Link>
          <p className="text-xs text-slate-500">
            {formatDate(row.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => (
        <div className="flex min-w-[12rem] items-center gap-3">
          <UserAvatar
            name={row.contactName}
            email={row.contactEmail}
            size={34}
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">
              {row.contactName}
            </p>
            <p className="truncate text-xs text-slate-500">
              {row.contactEmail}
            </p>
            <p className="truncate text-xs text-slate-400">
              {row.contactPhone}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "trip",
      header: "Trip",
      cell: (row) => (
        <div className="flex min-w-[12rem] items-center gap-3">
          {row.trip.heroImage ? (
            <Image
              src={row.trip.heroImage}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[9px] font-semibold text-slate-400">
              No img
            </span>
          )}
          <div className="min-w-0">
            <Link
              href={`/admin/trips/${row.trip.id}`}
              className="block truncate font-medium text-slate-900 hover:text-brand-dark hover:underline"
            >
              {row.trip.title}
            </Link>
            <p className="truncate text-xs text-slate-500">
              {row.trip.countryName}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "travel",
      header: "Travel date",
      sortable: true,
      cell: (row) => (
        <div className="whitespace-nowrap text-sm text-slate-700">
          {formatDate(row.departureDate)}
          <p className="text-xs text-slate-500">
            {row.adults} {row.adults === 1 ? "adult" : "adults"}
            {row.children > 0
              ? `, ${row.children} ${row.children === 1 ? "child" : "children"}`
              : ""}
          </p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      cell: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-semibold text-slate-900">
            {formatMoney(row.totalAmount, row.currency)}
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {row.currency}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row) => <StatusChip status={row.status} />,
    },
    {
      key: "payment",
      header: "Payment",
      cell: (row) => <StatusChip status={row.paymentStatus} />,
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
      sort={sort}
      getRowActions={rowActions}
      emptyTitle="No bookings found"
      emptyBody="Try adjusting the filters, or create a phone booking."
      emptyAction={
        <Link
          href="/admin/bookings/new"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
        >
          New booking
        </Link>
      }
      mobileCard={(row) => (
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Link
                href={`/admin/bookings/${row.id}`}
                className="text-sm font-semibold text-slate-900"
              >
                {row.ref}
              </Link>
              <p className="text-xs text-slate-500">
                {row.contactName} · {row.contactEmail}
              </p>
            </div>
            <StatusChip status={row.status} />
          </div>
          <p className="text-xs text-slate-600">
            {row.trip.title} · {formatDate(row.departureDate)}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800">
              {formatMoney(row.totalAmount, row.currency)}
            </span>
            <StatusChip status={row.paymentStatus} />
          </div>
        </div>
      )}
    />
  );
}
