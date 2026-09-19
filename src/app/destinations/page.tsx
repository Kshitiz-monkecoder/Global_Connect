import type { Metadata } from "next";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DestinationsHero from "@/components/destinations/DestinationsHero";
import CategoryStrip from "@/components/tours/CategoryStrip";
import PackagesExplorer from "@/components/tours/PackagesExplorer";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import { packageTrustStrip, tourFilterGroups, tourPackages } from "@/data/site";

export const metadata: Metadata = {
  title: "Destinations | Global Connect",
  description:
    "Handpicked destinations and holiday packages for every kind of traveler. Filter by destination, budget, duration and theme to find your perfect trip.",
};

export default function DestinationsPage() {
  return (
    <>
      <Header />

      <main className="flex-1 bg-white">
        <DestinationsHero />

        <div className="py-7">
          <Container>
            <CategoryStrip />
          </Container>
        </div>

        <Container className="pb-8">
          <PackagesExplorer packages={tourPackages} groups={tourFilterGroups} />
        </Container>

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
