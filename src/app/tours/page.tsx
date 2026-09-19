import type { Metadata } from "next";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ToursHero from "@/components/tours/ToursHero";
import CategoryStrip from "@/components/tours/CategoryStrip";
import FilterSidebar from "@/components/tours/FilterSidebar";
import TourResults from "@/components/tours/TourResults";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import { packageTrustStrip, tourFilterGroups, tourPackages } from "@/data/site";

export const metadata: Metadata = {
  title: "Holiday Packages | Global Connect",
  description:
    "Handpicked holiday packages for every kind of traveler. Filter by destination, budget, duration and theme to find your perfect trip.",
};

export default function ToursPage() {
  return (
    <>
      <Header />

      <main className="flex-1 bg-white">
        <ToursHero />

        <div className="py-7">
          <Container>
            <CategoryStrip />
          </Container>
        </div>

        <Container className="pb-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start lg:gap-8">
            <FilterSidebar groups={tourFilterGroups} />
            <TourResults packages={tourPackages} />
          </div>
        </Container>

        <Container className="pb-14">
          <PackageTrustStrip
            points={packageTrustStrip}
            heading="Why book Holiday Packages with Global Connect?"
          />
        </Container>
      </main>

      <Footer />
    </>
  );
}
