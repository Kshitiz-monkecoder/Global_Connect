import Container from "@/components/layout/Container";
import Hero from "@/components/sections/Hero";
import TrustBar from "@/components/sections/TrustBar";
import PopularDestinations from "@/components/sections/PopularDestinations";
import TravelOffers from "@/components/sections/TravelOffers";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";
import Footer from "@/components/layout/Footer";

export default function Home() {
  return (
    <>
      <main className="flex-1">
        <Hero />

        <section className="bg-cream py-14">
          <Container>
            <TrustBar />
          </Container>
        </section>

        <PopularDestinations />
        <TravelOffers />
        <FaqSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
