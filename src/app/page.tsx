import Container from "@/components/layout/Container";
import Hero from "@/components/sections/Hero";
import TrustBar from "@/components/sections/TrustBar";
import PopularDestinations from "@/components/sections/PopularDestinations";
import TravelOffers from "@/components/sections/TravelOffers";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";
import Footer from "@/components/layout/Footer";
import LiveRefresh from "@/components/realtime/LiveRefresh";
import { getDisplayCurrency } from "@/lib/currency";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/server/queries/site-settings";
import {
  getActiveCountries,
  getActiveOffers,
  getFaqs,
  getFeaturedTrips,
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
    settings,
    { locale },
  ] = await Promise.all([
    getActiveCountries(currency),
    getFeaturedTrips(6, currency),
    getActiveOffers("DEAL", currency),
    getActiveOffers("OFFER", currency),
    getFaqs(),
    getThemesWithCounts(),
    getSiteSettings(),
    getI18n(),
  ]);
  void locale;

  const { hero, stats } = settings;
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
            <TrustBar points={settings.trustBar} />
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
        <ContactSection contact={settings.contact} social={settings.social} />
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
