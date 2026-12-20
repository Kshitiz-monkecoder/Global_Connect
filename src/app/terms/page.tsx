import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "Terms & Conditions | Global Connect",
  description:
    "Read the booking terms and conditions for trips and services provided by Global Connect.",
};

export default async function TermsPage() {
  const settings = await getSiteSettings();
  return (
    <LegalDocument title="Terms & Conditions" content={settings.legal.terms} />
  );
}
