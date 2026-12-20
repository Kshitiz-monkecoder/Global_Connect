import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/feedback/EmptyState";
import Price from "@/components/currency/Price";
import { formatDate } from "@/lib/format";
import { requireUser } from "@/lib/auth/guards";
import { getUserBookings } from "@/server/queries/account";
import { AccountBookingsLiveWatcher } from "@/components/realtime/BookingStatusWatchers";
import type { AccountBookingView } from "@/types/booking";

export const metadata: Metadata = {
  title: "My bookings | MGR Global Connect",
  description: "View your upcoming, completed and cancelled trip bookings.",
};

const TABS = [
  { id: "upcoming", label: "Upcoming" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const STATUS_STYLES: Record<
  AccountBookingView["status"],
  { label: string; className: string }
> = {
  PENDING: { label: "Pending", className: "bg-amber-100 text-amber-800" },
  CONFIRMED: { label: "Confirmed", className: "bg-emerald-100 text-emerald-700" },
  COMPLETED: { label: "Completed", className: "bg-sky-100 text-sky-700" },
  CANCELLED: { label: "Cancelled", className: "bg-red-100 text-red-700" },
};

const PAYMENT_STYLES: Record<
  AccountBookingView["paymentStatus"],
  { label: string; className: string }
> = {
  UNPAID: { label: "Unpaid", className: "bg-amber-50 text-amber-700" },
  PARTIAL: { label: "Partial", className: "bg-sky-50 text-sky-700" },
  PAID: { label: "Paid", className: "bg-emerald-50 text-emerald-700" },
  REFUNDED: { label: "Refunded", className: "bg-line/50 text-body" },
};

function tabForBooking(status: AccountBookingView["status"]): TabId {
  if (status === "CANCELLED") return "cancelled";
  if (status === "COMPLETED") return "completed";
  return "upcoming";
}

export default async function AccountBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const tabParam = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const activeTab: TabId = TABS.some((tab) => tab.id === tabParam)
    ? (tabParam as TabId)
    : "upcoming";

  const bookings = await getUserBookings(user.id);

  const counts: Record<TabId, number> = {
    upcoming: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const booking of bookings) {
    counts[tabForBooking(booking.status)] += 1;
  }
  const visible = bookings.filter(
    (booking) => tabForBooking(booking.status) === activeTab
  );

  return (
    <div className="flex flex-col gap-6">
      <AccountBookingsLiveWatcher userId={user.id} />
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
          My bookings
        </h1>
        <p className="mt-1.5 text-sm text-body">
          Track your trip requests, confirmed departures and past journeys.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Booking status"
        className="flex flex-wrap gap-2 rounded-2xl border border-line bg-white p-2 shadow-sm"
      >
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={`/account/bookings?tab=${tab.id}`}
              role="tab"
              aria-selected={active}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-tours-purple-soft text-tours-purple"
                  : "text-body hover:bg-cream hover:text-ink"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  active
                    ? "bg-white text-tours-purple"
                    : "bg-cream text-body"
                }`}
              >
                {counts[tab.id]}
              </span>
            </Link>
          );
        })}
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon="Calendar"
          title="No bookings yet — explore India and Japan"
          body="When you send a booking request for a trip, it will appear here."
          action={
            <Button href="/tours" variant="gold" shape="pill">
              Explore trips
            </Button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="Calendar"
          title={`No ${activeTab} bookings`}
          body="Try another tab to see your other bookings."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {visible.map((booking) => {
            const status = STATUS_STYLES[booking.status];
            const payment = PAYMENT_STYLES[booking.paymentStatus];
            const travellers = booking.adults + booking.children;
            return (
              <Link
                key={booking.ref}
                href={`/bookings/${booking.ref}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-shadow hover:shadow-md sm:flex-row"
              >
                <div className="relative h-44 w-full shrink-0 sm:h-auto sm:w-56">
                  <Image
                    src={booking.trip.heroImage}
                    alt={booking.trip.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 224px"
                    className="object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-tours-purple">
                        {booking.trip.countryName}
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-ink group-hover:text-tours-purple">
                        {booking.trip.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-body">
                        {booking.trip.route}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${status.className}`}
                      >
                        {status.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${payment.className}`}
                      >
                        {payment.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-3">
                    <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                      <div>
                        <dt className="text-body">Departure</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {formatDate(booking.departureDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-body">Travellers</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {travellers} {travellers === 1 ? "traveller" : "travellers"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-body">Reference</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {booking.ref}
                        </dd>
                      </div>
                    </dl>
                    <Price
                      amount={booking.totalAmount}
                      currency={booking.currency}
                      className="font-display text-xl font-extrabold text-tours-purple"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
