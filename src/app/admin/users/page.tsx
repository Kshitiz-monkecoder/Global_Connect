import type { Metadata } from "next";
import Link from "next/link";
import FilterBar from "@/components/admin/kit/FilterBar";
import PageHeader from "@/components/admin/kit/PageHeader";
import StatusChip from "@/components/admin/kit/StatusChip";
import UserAvatar from "@/components/auth/UserAvatar";
import AdminUsersTable from "@/components/admin/users/AdminUsersTable";
import UserActions from "@/components/admin/users/UserActions";
import { requireAdmin } from "@/lib/auth/guards";
import {
  ADMIN_PAGE_SIZE,
  firstQueryParam,
  parseUsersListParams,
} from "@/lib/admin/management";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import {
  getAdminUserDetail,
  getAdminUsers,
  getAdminUserStats,
} from "@/server/queries/admin-m15";

export const metadata: Metadata = {
  title: "Users | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const X = getIcon("X");
const sectionClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const currentAdmin = await requireAdmin();
  const raw = await searchParams;
  const params = parseUsersListParams(raw);
  const selectedId = firstQueryParam(raw.user) ?? null;

  const [stats, list, detail] = await Promise.all([
    getAdminUserStats(),
    getAdminUsers(params),
    selectedId ? getAdminUserDetail(selectedId) : Promise.resolve(null),
  ]);

  const closeParams = new URLSearchParams();
  for (const key of ["q", "role", "status", "page"] as const) {
    if (params[key]) closeParams.set(key, String(params[key]));
  }
  const closeHref = closeParams.toString()
    ? `/admin/users?${closeParams.toString()}`
    : "/admin/users";

  const cardLabel =
    "text-xs font-semibold uppercase tracking-wider text-slate-500";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Users"
        subtitle="Manage client and admin accounts, roles and access."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total users", value: stats.total },
          { label: "Clients", value: stats.clients },
          { label: "Admins", value: stats.admins },
          { label: "Disabled", value: stats.disabled },
        ].map((card) => (
          <div key={card.label} className={sectionClass}>
            <p className={cardLabel}>{card.label}</p>
            <p className="mt-2 font-sans text-2xl font-bold text-slate-900">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <FilterBar
        filters={[
          {
            key: "q",
            label: "Search users",
            type: "search",
            placeholder: "Name, email or phone…",
          },
          {
            key: "role",
            label: "Role",
            type: "select",
            allLabel: "All roles",
            options: [
              { value: "user", label: "Client" },
              { value: "admin", label: "Admin" },
            ],
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            allLabel: "All statuses",
            options: [
              { value: "active", label: "Active" },
              { value: "disabled", label: "Disabled" },
            ],
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <AdminUsersTable
            rows={list.rows}
            total={list.total}
            page={list.page}
            pageSize={ADMIN_PAGE_SIZE}
            totalPages={list.totalPages}
          />
        </div>

        {detail && (
          <aside className="min-w-0">
            <div className={sectionClass}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-sans text-base font-bold text-slate-900">
                  User details
                </h2>
                <Link
                  href={closeHref}
                  aria-label="Close details"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={16} />
                </Link>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <UserAvatar
                  name={detail.fullName}
                  email={detail.email}
                  src={detail.avatarUrl}
                  size={44}
                />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {detail.fullName || "Unnamed user"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {detail.email}
                  </p>
                  {detail.phone && (
                    <p className="text-xs text-slate-500">{detail.phone}</p>
                  )}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusChip
                  status={detail.role}
                  label={detail.role === "admin" ? "Admin" : "Client"}
                />
                <StatusChip
                  status={detail.isActive ? "active" : "inactive"}
                  label={detail.isActive ? "Active" : "Disabled"}
                  tone={detail.isActive ? "success" : "danger"}
                />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500">Joined</dt>
                  <dd className="font-medium text-slate-800">
                    {formatDateTime(detail.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Last sign-in</dt>
                  <dd className="font-medium text-slate-800">
                    {detail.lastSignInAt
                      ? formatDateTime(detail.lastSignInAt)
                      : "Never"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Bookings</dt>
                  <dd className="font-medium text-slate-800">
                    {detail.bookingsCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Spend</dt>
                  <dd className="font-medium text-slate-800">
                    {formatMoney(detail.spend.INR, "INR")} /{" "}
                    {formatMoney(detail.spend.JPY, "JPY")}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <UserActions
                  userId={detail.id}
                  name={detail.fullName || detail.email}
                  role={detail.role}
                  isActive={detail.isActive}
                  isSelf={detail.id === currentAdmin.id}
                />
              </div>

              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Bookings
                </h3>
                {detail.bookings.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">No bookings yet.</p>
                ) : (
                  <ul className="mt-2 flex flex-col divide-y divide-slate-100">
                    {detail.bookings.map((booking) => (
                      <li key={booking.id} className="py-2 text-xs">
                        <Link
                          href={`/admin/bookings/${booking.id}`}
                          className="font-semibold text-slate-900 hover:underline"
                        >
                          {booking.ref}
                        </Link>
                        <p className="text-slate-500">
                          {booking.tripTitle} · {formatDate(booking.departureDate)}
                        </p>
                        <p className="text-slate-500">
                          {booking.status} · {booking.paymentStatus} ·{" "}
                          {formatMoney(booking.totalAmount, booking.currency)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Enquiries
                </h3>
                {detail.enquiries.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">No enquiries yet.</p>
                ) : (
                  <ul className="mt-2 flex flex-col divide-y divide-slate-100">
                    {detail.enquiries.map((enquiry) => (
                      <li key={enquiry.id} className="py-2 text-xs">
                        <Link
                          href={`/admin/enquiries?enquiry=${enquiry.id}`}
                          className="font-semibold text-slate-900 hover:underline"
                        >
                          {enquiry.ref ?? "Enquiry"}
                        </Link>
                        <p className="text-slate-500">
                          {enquiry.source} · {enquiry.status} ·{" "}
                          {formatDate(enquiry.createdAt)}
                        </p>
                        <p className="line-clamp-2 text-slate-500">
                          {enquiry.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
