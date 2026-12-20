import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import OfferCard from "@/components/travel/OfferCard";
import { getI18n } from "@/lib/i18n/server";
import type { OfferView } from "@/types/catalog";

export default async function TravelOffers({ offers }: { offers: OfferView[] }) {
  if (offers.length === 0) return null;
  const { t } = await getI18n();

  return (
    <section className="bg-white py-16">
      <Container>
        <SectionTitle eyebrow={t.home.limitedTime} title={t.home.travelOffers} />
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      </Container>
    </section>
  );
}
