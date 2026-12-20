import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "Cancellation Policy | MGR Global Connect",
  description:
    "Understand how cancellations, seat releases and refund reviews work for MGR Global Connect bookings.",
};

export default async function CancellationPage() {
  const [settings, { locale, t }] = await Promise.all([
    getSiteSettings(),
    getI18n(),
  ]);
  const content =
    locale === "ja"
      ? settings.legalJa.cancellation || settings.legal.cancellation
      : settings.legal.cancellation;
  return <LegalDocument title={t.legal.cancellation} content={content} />;
}
