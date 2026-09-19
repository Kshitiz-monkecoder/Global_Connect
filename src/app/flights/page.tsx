import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import FlightsExplorer from "@/components/flights/FlightsExplorer";
import { searchFlightOffers } from "@/lib/flights/duffel";
import { buildDefaultFlightQuery } from "@/lib/flights/query";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Flights | Global Connect",
  description:
    "Search and compare live flight fares, filter by stops, airlines and timings, and book your next journey with Global Connect.",
};

export default async function FlightsPage() {
  const initialQuery = buildDefaultFlightQuery();
  const initialResult = await searchFlightOffers(initialQuery);

  return (
    <>
      <Header />

      <main className="flex-1 bg-cream-dark">
        <Container className="py-6 sm:py-8">
          <FlightsExplorer
            initialQuery={initialQuery}
            initialResult={initialResult}
          />
        </Container>
      </main>

      <Footer />
    </>
  );
}
