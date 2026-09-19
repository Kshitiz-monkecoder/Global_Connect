import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import OfferCard from "@/components/travel/OfferCard";
import PromoBanner from "@/components/travel/PromoBanner";
import { travelOffers } from "@/data/site";

export default function TravelOffers() {
  return (
    <section className="bg-white py-16">
      <Container>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
          <div>
            <SectionTitle eyebrow="Limited Time" title="Travel Offers by Global Connect" />
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {travelOffers.map((offer) => (
                <OfferCard key={offer.id} offer={offer} />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-5">
            <PromoBanner />
          </div>
        </div>
      </Container>
    </section>
  );
}
