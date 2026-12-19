import Container from "@/components/layout/Container";
import Hero from "@/components/sections/Hero";
import TrustBar from "@/components/sections/TrustBar";
import PopularDestinations from "@/components/sections/PopularDestinations";
import TravelOffers from "@/components/sections/TravelOffers";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";
import Footer from "@/components/layout/Footer";
import { getDisplayCurrency } from "@/lib/currency";
import {
  normalizeHeroSettings,
  normalizeSiteStats,
} from "@/lib/site-settings";
import {
  getActiveCountries,
  getActiveOffers,
  getFaqs,
  getFeaturedTrips,
  getSiteSetting,
  getThemesWithCounts,
} from "@/server/queries/catalog";

export default async function Home() {
  const currency = await getDisplayCurrency();

  const [
    countries,
    featured,
    deals,
    offers,
    faqs,
    themes,
    heroRaw,
    statsRaw,
  ] = await Promise.all([
    getActiveCountries(currency),
    getFeaturedTrips(6, currency),
    getActiveOffers("DEAL", currency),
    getActiveOffers("OFFER", currency),
    getFaqs(),
    getThemesWithCounts(),
    getSiteSetting<unknown>("hero"),
    getSiteSetting<unknown>("stats"),
  ]);

  const hero = normalizeHeroSettings(heroRaw);
  const stats = normalizeSiteStats(statsRaw);
  const countryOptions = countries.map((country) => ({
    slug: country.slug,
    name: country.name,
  }));

  return (
    <>
      <main className="flex-1">
        <Hero hero={hero} stats={stats} countries={countryOptions} />

        <section className="bg-cream py-14">
          <Container>
            <TrustBar />
          </Container>
        </section>

        <PopularDestinations
          countries={countries}
          featured={featured}
          themes={themes}
          deals={deals}
        />
        <TravelOffers offers={offers} />
        <FaqSection faqs={faqs} />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
