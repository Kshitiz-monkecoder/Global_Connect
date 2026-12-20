import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import ExploreThemes from "@/components/sections/ExploreThemes";
import DestinationCard from "@/components/travel/DestinationCard";
import DealCard from "@/components/travel/DealCard";
import PackageCard from "@/components/travel/PackageCard";
import type { CountryView, OfferView, TripCardView } from "@/types/catalog";
import type { TourTheme } from "@/types/travel";
import { getI18n } from "@/lib/i18n/server";

export default async function PopularDestinations({
  countries,
  featured,
  themes,
  deals,
}: {
  countries: CountryView[];
  featured: TripCardView[];
  themes: TourTheme[];
  deals: OfferView[];
}) {
  const { t } = await getI18n();
  const hasMain =
    countries.length > 0 || featured.length > 0 || themes.length > 0;

  if (!hasMain && deals.length === 0) return null;

  return (
    <section className="bg-white py-16">
      <Container>
        <div
          className={`grid grid-cols-1 gap-10 ${
            hasMain && deals.length > 0
              ? "lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8"
              : ""
          }`}
        >
          {hasMain && (
            <div className="flex min-w-0 flex-col gap-8">
              {themes.length > 0 && <ExploreThemes themes={themes} />}

              {countries.length > 0 && (
                <div>
                  <SectionTitle
                    eyebrow={t.home.eyebrow}
                    title={t.home.popularDestinations}
                  />
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {countries.map((country) => (
                      <DestinationCard
                        key={country.id}
                        destination={country}
                        href={`/destinations/${country.slug}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {featured.length > 0 && (
                <div>
                  <SectionTitle
                    eyebrow={t.home.featuredJourneys}
                    title={t.home.featuredTrips}
                  />
                  <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {featured.map((trip) => (
                      <PackageCard key={trip.id} trip={trip} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {deals.length > 0 && (
            <div className="lg:sticky lg:top-6 lg:self-start">
              <DealCard deals={deals} />
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
