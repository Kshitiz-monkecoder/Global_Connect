import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import ExploreThemes from "@/components/sections/ExploreThemes";
import DestinationCard from "@/components/travel/DestinationCard";
import DealCard from "@/components/travel/DealCard";
import { popularDestinations, featuredDeals } from "@/data/site";

export default function PopularDestinations() {
  return (
    <section className="bg-white py-16">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
          <div className="flex min-w-0 flex-col gap-8">
            <ExploreThemes />

            <div>
              <SectionTitle
                eyebrow="Handpicked For You"
                title="Popular Destinations"
              />
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {popularDestinations.map((destination) => (
                  <DestinationCard key={destination.id} destination={destination} />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-6 lg:self-start">
            <DealCard deals={featuredDeals} />
          </div>
        </div>
      </Container>
    </section>
  );
}
