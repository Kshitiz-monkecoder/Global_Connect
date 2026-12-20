"use client";

import { useSearchParams } from "next/navigation";
import DataTable, {
  type DataTableAction,
  type DataTableColumn,
} from "@/components/admin/kit/DataTable";
import StatusChip from "@/components/admin/kit/StatusChip";
import UserAvatar from "@/components/auth/UserAvatar";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { AdminUserRow } from "@/types/admin-m15";

export interface AdminUsersTableProps {
  rows: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function AdminUsersTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
}: AdminUsersTableProps) {
  const searchParams = useSearchParams();

  const detailHref = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("user", id);
    return `/admin/users?${params.toString()}`;
  };

  const columns: DataTableColumn<AdminUserRow>[] = [
    {
      key: "user",
      header: "User",
      cell: (row) => (
        <div className="flex min-w-[13rem] items-center gap-3">
          <UserAvatar
            name={row.fullName}
            email={row.email}
            src={row.avatarUrl}
            size={36}
          />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">
              {row.fullName || "Unnamed user"}
            </p>
            <p className="truncate text-xs text-slate-500">{row.email}</p>
            {row.phone && (
              <p className="truncate text-xs text-slate-400">{row.phone}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (row) => (
        <StatusChip
          status={row.role}
          label={row.role === "admin" ? "Admin" : "Client"}
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <StatusChip
          status={row.isActive ? "active" : "inactive"}
          label={row.isActive ? "Active" : "Disabled"}
          tone={row.isActive ? "success" : "danger"}
        />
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
      key: "spend",
      header: "Spend (INR / JPY)",
      cell: (row) => (
        <div className="whitespace-nowrap text-xs">
          <p className="font-semibold text-slate-800">
            {row.spend.INR > 0 ? formatMoney(row.spend.INR, "INR") : "—"}
          </p>
          <p className="text-slate-500">
            {row.spend.JPY > 0 ? formatMoney(row.spend.JPY, "JPY") : "—"}
          </p>
        </div>
      ),
    },
    {
      key: "lastSignIn",
      header: "Last sign-in",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {row.lastSignInAt ? formatDateTime(row.lastSignInAt) : "Never"}
        </span>
      ),
    },
    {
      key: "joined",
      header: "Joined",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
  ];

  const rowActions = (row: AdminUserRow): DataTableAction[] => [
    { label: "View details", href: detailHref(row.id) },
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
      emptyTitle="No users found"
      emptyBody="Try adjusting the filters."
      mobileCard={(row) => (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {row.fullName || "Unnamed user"}
              </p>
              <p className="truncate text-xs text-slate-500">{row.email}</p>
            </div>
            <StatusChip
              status={row.role}
              label={row.role === "admin" ? "Admin" : "Client"}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {row.bookingsCount} bookings ·{" "}
              {row.isActive ? "Active" : "Disabled"}
            </span>
            <a
              href={detailHref(row.id)}
              className="font-semibold text-brand-gold-dark"
            >
              View details
            </a>
          </div>
        </div>
      )}
    />
  );
}
