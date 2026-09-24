import Image from "next/image";
import StatusBadge from "@/components/admin/StatusBadge";
import { recentBookings } from "@/data/admin";

export default function RecentBookings() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Recent Bookings
        </h2>
        <span
          title="Coming soon"
          className="cursor-not-allowed text-sm font-semibold text-slate-300"
        >
          View All
        </span>
      </div>

      <ul className="mt-4 flex flex-col divide-y divide-slate-100">
        {recentBookings.map((booking) => (
          <li key={booking.id} className="flex items-center gap-3 py-3">
            <Image
              src={booking.image}
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {booking.title}
              </p>
              <p className="truncate text-xs text-slate-500">
                {booking.id} &middot; {booking.date}
              </p>
            </div>
            <div className="hidden sm:block">
              <StatusBadge status={booking.status} />
            </div>
            <span className="w-20 shrink-0 text-right text-sm font-semibold text-slate-900 sm:w-24">
              {booking.amount}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
