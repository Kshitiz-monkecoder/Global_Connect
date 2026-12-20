import type { Metadata } from "next";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DestinationsHero from "@/components/destinations/DestinationsHero";
import DestinationCard from "@/components/travel/DestinationCard";
import PackageCard from "@/components/travel/PackageCard";
import SectionTitle from "@/components/ui/SectionTitle";
import EmptyState from "@/components/feedback/EmptyState";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import LiveRefresh from "@/components/realtime/LiveRefresh";
import { packageTrustStrip } from "@/data/site";
import { getDisplayCurrency } from "@/lib/currency";
import {
  getActiveCountries,
  getFeaturedTrips,
} from "@/server/queries/catalog";

export const metadata: Metadata = {
  title: "Destinations | MGR Global Connect",
  description:
    "Choose India or Japan and explore handpicked trips, itineraries and departure dates.",
};

export default async function DestinationsPage() {
  const currency = await getDisplayCurrency();
  const [countries, featured] = await Promise.all([
    getActiveCountries(currency),
    getFeaturedTrips(6, currency),
  ]);

  return (
    <>
      <Header />

      <main className="flex-1 bg-white">
        <DestinationsHero
          countries={countries.map((country) => ({
            slug: country.slug,
            name: country.name,
          }))}
        />

        <section className="py-12">
          <Container>
            <SectionTitle
              eyebrow="Where To?"
              title="Choose your destination"
              description="Two countries, handpicked journeys. Pick a destination to browse trips in that country."
            />

            {countries.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {countries.map((country) => (
                  <DestinationCard
                    key={country.id}
                    destination={country}
                    href={`/destinations/${country.slug}`}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-8">
                <EmptyState
                  icon="Globe"
                  title="No destinations available yet"
                  body="Destinations will appear here once they are published."
                />
              </div>
            )}
          </Container>
        </section>

        {featured.length > 0 && (
          <section className="pb-12">
            <Container>
              <SectionTitle
                eyebrow="Handpicked For You"
                title="Featured trips"
              />
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {featured.map((trip) => (
                  <PackageCard key={trip.id} trip={trip} />
                ))}
              </div>
            </Container>
          </section>
        )}

        <Container className="pb-14">
          <PackageTrustStrip
            points={packageTrustStrip}
            heading="Why book with MGR Global Connect?"
          />
        </Container>
      </main>

      <Footer />
      <LiveRefresh
        tables={[
          { table: "trips" },
          { table: "countries" },
          { table: "offers" },
          { table: "faqs" },
          { table: "site_settings" },
        ]}
      />
    </>
  );
}
