import type { Metadata } from "next";
import LegalDocument from "@/components/content/LegalDocument";
import { getSiteSettings } from "@/server/queries/site-settings";

export const metadata: Metadata = {
  title: "Cancellation Policy | Global Connect",
  description:
    "Understand how cancellations, seat releases and refund reviews work for Global Connect bookings.",
};

export default async function CancellationPage() {
  const settings = await getSiteSettings();
  return (
    <LegalDocument
      title="Cancellation Policy"
      content={settings.legal.cancellation}
    />
  );
}
