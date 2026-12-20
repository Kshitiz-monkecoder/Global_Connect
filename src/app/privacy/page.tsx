import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "Privacy Policy | Global Connect",
};

export default async function PrivacyPage() {
  const settings = await getSiteSettings();
  return <LegalDocument title="Privacy Policy" content={settings.legal.privacy} />;
}
