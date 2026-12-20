import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "About Us | Global Connect",
  description:
    "Learn about Global Connect, a boutique travel company crafting handpicked journeys across India and Japan.",
};

export default async function AboutPage() {
  const settings = await getSiteSettings();
  return <LegalDocument title="About Us" content={settings.legal.about} />;
}
