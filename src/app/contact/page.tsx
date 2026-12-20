import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ContactHero from "@/components/contact/ContactHero";
import HelpTopics from "@/components/contact/HelpTopics";
import ContactForm from "@/components/contact/ContactForm";
import CountrySupport from "@/components/contact/CountrySupport";
import HelpStats from "@/components/contact/HelpStats";
import UrgentHelp from "@/components/contact/UrgentHelp";
import { getIcon } from "@/lib/icons";
import { getSiteSettings } from "@/server/queries/site-settings";

const ChevronRight = getIcon("ChevronRight");

export const metadata: Metadata = {
  title: "Contact Us | Global Connect",
  description:
    "Live assistance, anytime, anywhere. Connect with Global Connect travel experts 24x7 by live chat, phone or WhatsApp.",
};

export default async function ContactPage() {
  const settings = await getSiteSettings();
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
            <span className="font-medium text-ink">Live Assistance</span>
          </nav>
        </Container>

        <ContactHero />
        <HelpTopics />
        <ContactForm />
        <CountrySupport contact={settings.contact} />
        <HelpStats />
        <UrgentHelp phone={settings.contact.phone} hours={settings.contact.hours} />
      </main>

      <Footer />
    </>
  );
}
