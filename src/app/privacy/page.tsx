import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "Privacy Policy | MGR Global Connect",
  description:
    "How MGR Global Connect collects, uses and protects the personal information you share with us.",
};

export default async function PrivacyPage() {
  const [settings, { locale, t }] = await Promise.all([
    getSiteSettings(),
    getI18n(),
  ]);
  const content =
    locale === "ja"
      ? settings.legalJa.privacy || settings.legal.privacy
      : settings.legal.privacy;
  return <LegalDocument title={t.legal.privacy} content={content} />;
}
