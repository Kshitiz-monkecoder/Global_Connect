import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/admin/kit/PageHeader";
import TripEditor from "@/components/admin/trips/TripEditor";
import { requireAdmin } from "@/lib/auth/guards";
import { getIcon } from "@/lib/icons";
import {
  getAdminCountryOptions,
  getAdminFxJpyPerInr,
  getAdminTripById,
} from "@/server/queries/admin-trips";

export const metadata: Metadata = {
  title: "Edit trip | Global Connect Admin",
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
        title={trip.title}
        subtitle={`Edit trip · ${trip.countryName} · /tours/${trip.slug}`}
      />

      <TripEditor
        mode="edit"
        trip={trip}
        countries={countries}
        fxJpyPerInr={fxJpyPerInr}
      />
    </div>
  );
}
