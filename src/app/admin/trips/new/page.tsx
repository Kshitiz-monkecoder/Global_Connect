import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/admin/kit/PageHeader";
import TripEditor from "@/components/admin/trips/TripEditor";
import { requireAdmin } from "@/lib/auth/guards";
import { todayDateOnly } from "@/lib/admin/departures";
import { getIcon } from "@/lib/icons";
import {
  getAdminCountryOptions,
  getAdminFxJpyPerInr,
} from "@/server/queries/admin-trips";

export const metadata: Metadata = {
  title: "New trip | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const ChevronLeft = getIcon("ChevronLeft");

export default async function AdminNewTripPage() {
  await requireAdmin();
  const [countries, fxJpyPerInr] = await Promise.all([
    getAdminCountryOptions(),
    getAdminFxJpyPerInr(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin/trips"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft size={15} />
          Back to trips
        </Link>
      </div>

      <PageHeader
        title="New trip"
        subtitle="Create a trip as a draft, then complete the publish checklist when it is ready."
      />

      <TripEditor
        mode="create"
        countries={countries}
        fxJpyPerInr={fxJpyPerInr}
        departures={[]}
        today={todayDateOnly()}
      />
    </div>
  );
}
