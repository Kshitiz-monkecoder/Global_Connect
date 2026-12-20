import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/admin/kit/PageHeader";
import NewBookingForm from "@/components/admin/bookings/NewBookingForm";
import { requireAdmin } from "@/lib/auth/guards";
import { getIcon } from "@/lib/icons";
import { getAdminBookableTrips } from "@/server/queries/admin-bookings";

export const metadata: Metadata = {
  title: "New booking | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const ChevronLeft = getIcon("ChevronLeft");

export default async function AdminNewBookingPage() {
  await requireAdmin();
  const trips = await getAdminBookableTrips();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft size={15} />
          Back to bookings
        </Link>
      </div>

      <PageHeader
        title="New booking"
        subtitle="Create a phone or walk-in booking for an existing or new client."
      />

      <NewBookingForm trips={trips} />
    </div>
  );
}
