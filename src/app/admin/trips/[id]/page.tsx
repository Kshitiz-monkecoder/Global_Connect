import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/admin/kit/PageHeader";
import TripEditor from "@/components/admin/trips/TripEditor";
import TripTranslationEditor from "@/components/admin/trips/TripTranslationEditor";
import { requireAdmin } from "@/lib/auth/guards";
import { todayDateOnly } from "@/lib/admin/departures";
import { getIcon } from "@/lib/icons";
import {
  getAdminCountryOptions,
  getAdminFxJpyPerInr,
  getAdminTripById,
} from "@/server/queries/admin-trips";
import { getAdminDeparturesForTrip } from "@/server/queries/departures";
import { getTripTranslation } from "@/server/queries/trip-translations";

export const metadata: Metadata = {
  title: "Edit trip | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const ChevronLeft = getIcon("ChevronLeft");

export default async function AdminEditTripPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const trip = await getAdminTripById(id);
  if (!trip) notFound();

  const [countries, fxJpyPerInr, departures, translation] = await Promise.all([
    getAdminCountryOptions(),
    getAdminFxJpyPerInr(),
    getAdminDeparturesForTrip(id),
    getTripTranslation(id, "ja"),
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
        title={trip.title}
        subtitle={`Edit trip · ${trip.countryName} · /tours/${trip.slug}`}
      />

      <TripEditor
        mode="edit"
        trip={trip}
        countries={countries}
        fxJpyPerInr={fxJpyPerInr}
        departures={departures}
        today={todayDateOnly()}
      />

      <TripTranslationEditor tripId={trip.id} initial={translation} />
    </div>
  );
}
