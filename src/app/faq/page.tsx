import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import FaqSection from "@/components/sections/FaqSection";
import { getFaqs } from "@/server/queries/catalog";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");

export const metadata: Metadata = {
  title: "Frequently Asked Questions | MGR Global Connect",
  description:
    "Answers to common questions about booking, payments, departures and support for MGR Global Connect trips.",
};

export default async function FaqPage() {
  const faqs = await getFaqs();
  return (
    <>
      <Header />
      <main className="flex-1 bg-white">
        <Container>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 py-5 text-sm text-body"
          >
            <Link href="/" className="transition-colors hover:text-brand-dark">
              Home
            </Link>
            <ChevronRight size={15} />
            <span className="font-medium text-ink">FAQ</span>
          </nav>
        </Container>
        {faqs.length > 0 ? (
          <FaqSection faqs={faqs} />
        ) : (
          <Container className="py-16">
            <h1 className="font-display text-3xl font-bold text-ink">
              Frequently Asked Questions
            </h1>
            <p className="mt-3 text-sm text-body">
              No FAQs have been published yet.
            </p>
          </Container>
        )}
      </main>
      <Footer />
    </>
  );
}
