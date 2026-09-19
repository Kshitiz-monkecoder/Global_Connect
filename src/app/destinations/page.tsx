import type { Metadata } from "next";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SectionTitle from "@/components/ui/SectionTitle";
import DestinationsHero from "@/components/destinations/DestinationsHero";
import DestinationsBrowser from "@/components/destinations/DestinationsBrowser";
import DestinationRegionMap from "@/components/destinations/DestinationRegionMap";
import PackageCard from "@/components/travel/PackageCard";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import {
  destinationFilters,
  destinations,
  packageTrustStrip,
  tourPackages,
} from "@/data/site";

export const metadata: Metadata = {
  title: "Destinations | Global Connect",
  description:
    "Explore handpicked destinations across seven regions, from the Himalayas and Southeast Asia to Europe, Dubai, South Africa and Australia & New Zealand.",
};

export default function DestinationsPage() {
  const featuredTours = tourPackages.slice(0, 4);

  return (
    <>
      <Header />

      <main className="flex-1 bg-white">
        <DestinationsHero />

        <section className="py-12">
          <Container>
            <SectionTitle
              eyebrow="Browse By Region"
              title="Our Destinations"
              description="Filter by the region you would like to explore, or sort by the number of tours we run there."
            />

            <div className="mt-8">
              <DestinationsBrowser
                destinations={destinations}
                filters={destinationFilters}
              />
            </div>
          </Container>
        </section>

        <DestinationRegionMap />

        <section className="py-16">
          <Container>
            <SectionTitle
              eyebrow="Handpicked"
              title="Top Tours in These Destinations"
              description="A few of our most-booked journeys — the fastest way to turn a destination into an itinerary."
            />

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {featuredTours.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  badge={pkg.badge}
                  inclusions={pkg.inclusions}
                />
              ))}
            </div>
          </Container>
        </section>

        <Container className="pb-14">
          <PackageTrustStrip
            points={packageTrustStrip}
            heading="Why book with Global Connect?"
          />
        </Container>
      </main>

      <Footer />
    </>
  );
}
