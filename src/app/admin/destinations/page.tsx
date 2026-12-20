import type { Metadata } from "next";
import DestinationAdminCard from "@/components/admin/DestinationAdminCard";
import PageHeader from "@/components/admin/kit/PageHeader";
import EmptyState from "@/components/feedback/EmptyState";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminDestinations } from "@/server/queries/destinations";

export const metadata: Metadata = {
  title: "Destinations | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

export default async function AdminDestinationsPage() {
  await requireAdmin();
  const destinations = await getAdminDestinations();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Destinations"
        subtitle="Manage the India and Japan destination pages shown on the public site."
      />

      {destinations.length === 0 ? (
        <EmptyState
          icon="Globe"
          title="No destinations yet"
          body="Destinations will appear here once the database is seeded."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {destinations.map((destination) => (
            <DestinationAdminCard
              key={destination.id}
              destination={destination}
            />
          ))}
        </div>
      )}
    </div>
  );
}
