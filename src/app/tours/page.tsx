import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import ToursSearchBar from "@/components/travel/ToursSearchBar";
import PackageListingHero from "@/components/sections/PackageListingHero";
import CategoryStrip from "@/components/tours/CategoryStrip";
import TripsExplorer from "@/components/tours/TripsExplorer";
import PackageSidebar from "@/components/sections/PackageSidebar";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import LiveRefresh from "@/components/realtime/LiveRefresh";
import {
  defaultPackagePageContent,
  packageFeatureBadges,
  packageTrustStrip,
} from "@/data/site";
import { getDisplayCurrency } from "@/lib/currency";
import { parseTripSearchParams } from "@/lib/trips/searchParams";
import { getSiteSettings } from "@/server/queries/site-settings";
import type { WhyBookPoint } from "@/types/travel";
import {
  getActiveCountries,
  getThemesWithCounts,
  getTrips,
} from "@/server/queries/catalog";

export const metadata: Metadata = {
  title: "Holiday Packages | MGR Global Connect",
  description:
    "Browse handpicked trips across India and Japan, filter by country, budget, duration and theme, and compare real prices.",
};

export default async function ToursPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = parseTripSearchParams(await searchParams);
  const currency = await getDisplayCurrency();

  const [result, themes, countries, settings] = await Promise.all([
    getTrips({
      currency,
      country: search.country,
      q: search.q,
      duration: search.duration,
      budget: search.budget,
      theme: search.theme,
      month: search.month,
      rating: search.rating,
      sort: search.sort,
      page: search.page,
    }),
    getThemesWithCounts(),
    getActiveCountries(currency),
    getSiteSettings(),
  ]);

  const stats = settings.stats;
  const whyBookPoints: WhyBookPoint[] = [
    ...(stats.topRated
      ? [
          {
            id: "top-rated-travelers",
            text: `Top rated by ${stats.topRated} travelers`,
            icon: "UsersRound",
          },
        ]
      : []),
    { id: "best-price", text: "Best price guaranteed", icon: "Tag" },
    { id: "handpicked", text: "Handpicked by travel experts", icon: "Award" },
    { id: "support-247", text: "24x7 customer support", icon: "Headphones" },
  ];

  const banners = result.trips.slice(0, 3);

  return (
    <>
      <Header />

      <main className="flex-1 bg-cream-dark">
        <ToursSearchBar initialQuery={search.q} />

        <div className="py-8 sm:py-10">
          <Container>
            <PackageListingHero
              content={defaultPackagePageContent}
              featureBadges={packageFeatureBadges}
              banners={banners}
            />
          </Container>

          {themes.length > 0 && (
            <div className="py-7">
              <Container>
                <CategoryStrip themes={themes} />
              </Container>
            </div>
          )}

          <Container className="mt-8">
            <TripsExplorer
              state={search}
              currency={currency}
              trips={result.trips}
              total={result.total}
              page={result.page}
              pageSize={result.pageSize}
              totalPages={result.totalPages}
              hasReviews={result.hasReviews}
              themes={themes.map((theme) => theme.label)}
              countries={countries.map((country) => ({
                slug: country.slug,
                name: country.name,
              }))}
              aside={
                <PackageSidebar
                  breadcrumbLabel={defaultPackagePageContent.breadcrumbLabel}
                  whyBookPoints={whyBookPoints}
                  contact={settings.contact}
                />
              }
            />
          </Container>

          <Container className="mt-8">
            <PackageTrustStrip points={packageTrustStrip} />
          </Container>
        </div>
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
