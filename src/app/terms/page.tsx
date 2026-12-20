import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "Terms & Conditions | MGR Global Connect",
  description:
    "Read the booking terms and conditions for trips and services provided by MGR Global Connect.",
};

export default async function TermsPage() {
  const [settings, { locale, t }] = await Promise.all([
    getSiteSettings(),
    getI18n(),
  ]);
  const content =
    locale === "ja"
      ? settings.legalJa.terms || settings.legal.terms
      : settings.legal.terms;
  return <LegalDocument title={t.legal.terms} content={content} />;
}
