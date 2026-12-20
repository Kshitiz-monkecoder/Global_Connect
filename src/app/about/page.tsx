import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "About Us | MGR Global Connect",
  description:
    "Learn about MGR Global Connect, a boutique travel company crafting handpicked journeys across India and Japan.",
};

export default async function AboutPage() {
  const [settings, { locale, t }] = await Promise.all([
    getSiteSettings(),
    getI18n(),
  ]);
  const content =
    locale === "ja"
      ? settings.legalJa.about || settings.legal.about
      : settings.legal.about;
  return <LegalDocument title={t.legal.about} content={content} />;
}
