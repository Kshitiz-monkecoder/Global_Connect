import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import PlanTripForm from "@/components/plan/PlanTripForm";

export const metadata: Metadata = {
  title: "Plan Your Trip | MGR Global Connect",
  description:
    "Tell us where you'd like to go, when and who's travelling, and our travel experts will craft a custom India or Japan trip.",
};

export default function PlanYourTripPage() {
  return (
    <>
      <Header />
      <main className="flex-1 bg-cream/40">
        <Container className="py-10 sm:py-14">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center rounded-full bg-brand-gold/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-brand-gold-dark">
              Plan Your Trip
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-ink sm:text-4xl">
              Tell us how you&apos;d like to travel
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-body">
              Share a few details about your ideal India or Japan trip and our
              travel experts will get back to you with ideas within one working
              day.
            </p>
          </div>

          <div className="mx-auto mt-8 max-w-3xl">
            <PlanTripForm />
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
