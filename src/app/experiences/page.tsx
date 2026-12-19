import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { features } from "@/config/features";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SectionTitle from "@/components/ui/SectionTitle";
import Button from "@/components/ui/Button";
import ExperiencesHero from "@/components/experiences/ExperiencesHero";
import ExperiencesBrowser from "@/components/experiences/ExperiencesBrowser";
import ExperienceSpotlight from "@/components/experiences/ExperienceSpotlight";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import { getIcon } from "@/lib/icons";
import {
  experienceTypeFilters,
  experiences,
  packageTrustStrip,
  popularDestinations,
} from "@/data/site";

const MapPin = getIcon("MapPin");

export const metadata: Metadata = {
  title: "Experiences | Global Connect",
  description:
    "Curated experiences around the world — hot-air ballooning, safaris, reef dives, food trails and scenic rail journeys, all bookable with Global Connect.",
};

export default function ExperiencesPage() {
  if (!features.experiences) notFound();

  const linkedDestinations = popularDestinations.slice(0, 6);

  return (
    <>
      <Header />

      <main className="flex-1 bg-white">
        <ExperiencesHero />

        <section className="py-12">
          <Container>
            <SectionTitle
              eyebrow="Things To Do"
              title="Curated Experiences"
              description="Pick the kind of experience you are after, or sort by price and rating to find your next one."
            />

            <div className="mt-8">
              <ExperiencesBrowser
                experiences={experiences}
                filters={experienceTypeFilters}
              />
            </div>
          </Container>
        </section>

        <ExperienceSpotlight />

        <section className="py-16">
          <Container>
            <SectionTitle
              eyebrow="Plan Around It"
              title="Explore Experiences by Destination"
              description="Every experience runs in one of our covered regions. Jump into a destination to build a trip around it."
            />

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {linkedDestinations.map((destination) => (
                <Link
                  key={destination.id}
                  href="/destinations"
                  className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-brand-dark/30 hover:bg-cream"
                >
                  <MapPin size={15} className="shrink-0 text-brand-gold-dark" />
                  {destination.name}
                  <span className="text-xs text-body">
                    {destination.tourCount}+
                  </span>
                </Link>
              ))}

              <Button href="/destinations" variant="dark" shape="rounded" size="sm">
                View All Destinations
              </Button>
            </div>
          </Container>
        </section>

        <Container className="pb-14">
          <PackageTrustStrip
            points={packageTrustStrip}
            heading="Why book experiences with Global Connect?"
          />
        </Container>
      </main>

      <Footer />
    </>
  );
}
