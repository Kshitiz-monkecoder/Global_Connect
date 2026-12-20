import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CountryHero from "@/components/destinations/CountryHero";
import CategoryStrip from "@/components/tours/CategoryStrip";
import TripsExplorer from "@/components/tours/TripsExplorer";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import LiveRefresh from "@/components/realtime/LiveRefresh";
import { packageTrustStrip } from "@/data/site";
import { getDisplayCurrency } from "@/lib/currency";
import { parseTripSearchParams } from "@/lib/trips/searchParams";
import {
  getCountryBySlug,
  getThemesWithCounts,
  getTrips,
} from "@/server/queries/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const { country: slug } = await params;
  const country = await getCountryBySlug(slug);
  if (!country) notFound();
  return {
    title: `${country.name} Trips | MGR Global Connect`,
    description: country.description,
  };
}

export default async function CountryPage({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { country: slug } = await params;
  const [country, currency] = await Promise.all([
    getCountryBySlug(slug),
    getDisplayCurrency(),
  ]);

  if (!country) notFound();

  const search = parseTripSearchParams(await searchParams);

  const [result, themes] = await Promise.all([
    getTrips({
      currency,
      country: slug,
      q: search.q,
      duration: search.duration,
      budget: search.budget,
      theme: search.theme,
      month: search.month,
      rating: search.rating,
      sort: search.sort,
      page: search.page,
    }),
    getThemesWithCounts(slug),
  ]);

  return (
    <>
      <Header />

      <main className="flex-1 bg-white">
        <CountryHero country={country} />

        <div className="py-7">
          <Container>
            <CategoryStrip themes={themes} />
          </Container>
        </div>

        <Container className="pb-8">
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
          />
        </Container>

        <Container className="pb-14">
          <PackageTrustStrip
            points={packageTrustStrip}
            heading={`Why book ${country.name} with MGR Global Connect?`}
          />
        </Container>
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
