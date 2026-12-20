import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Poppins, Dancing_Script } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { CurrencyProvider } from "@/components/currency/CurrencyProvider";
import { WishlistProvider } from "@/components/account/WishlistProvider";
import { ConfirmProvider } from "@/components/feedback/ConfirmDialog";
import { ToastProvider } from "@/components/feedback/ToastProvider";
import { getDisplayCurrency } from "@/lib/currency";
import { getWishlistIdsForCurrentUser } from "@/server/queries/account";
import { getSiteSettings } from "@/server/queries/site-settings";
import AnnouncementBanner from "@/components/content/AnnouncementBanner";
import CaretGuard from "@/components/system/CaretGuard";
import LocaleProvider from "@/components/i18n/LocaleProvider";
import { getI18n } from "@/lib/i18n/server";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const script = Dancing_Script({
  variable: "--font-script",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "MGR Global Connect | Explore Beyond Limits",
  description:
    "Handpicked journeys across India and Japan. Discover tours, destinations and transparent pricing with MGR Global Connect.",
  alternates: {
    canonical: "/",
    languages: {
      en: `${siteUrl}`,
      ja: `${siteUrl}/ja`,
      "x-default": `${siteUrl}`,
    },
  },
  openGraph: {
    title: "MGR Global Connect | Explore Beyond Limits",
    description:
      "Handpicked journeys across India and Japan. Discover tours, destinations and transparent pricing with MGR Global Connect.",
    url: "/",
    siteName: "MGR Global Connect",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/images/hero-boat.jpg",
        alt: "MGR Global Connect handpicked journeys across India and Japan",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MGR Global Connect | Explore Beyond Limits",
    description:
      "Handpicked journeys across India and Japan. Discover tours, destinations and transparent pricing with MGR Global Connect.",
    images: ["/images/hero-boat.jpg"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [currency, wishlistIds, settings, { locale, t }] = await Promise.all([
    getDisplayCurrency(),
    getWishlistIdsForCurrentUser(),
    getSiteSettings(),
    getI18n(),
  ]);

  return (
    <html
      lang={locale}
      className={`${jakarta.variable} ${poppins.variable} ${script.variable} h-full antialiased`}
    >
      <body
        contentEditable={false}
        className="min-h-full flex flex-col bg-cream text-ink font-sans"
      >
        <LocaleProvider locale={locale} dictionary={t}>
          <CaretGuard />
          <AnnouncementBanner announcement={settings.announcement} />
          <CurrencyProvider initialCurrency={currency}>
            <AuthProvider>
              <ToastProvider>
                <WishlistProvider initialIds={wishlistIds}>
                  <ConfirmProvider>{children}</ConfirmProvider>
                </WishlistProvider>
              </ToastProvider>
            </AuthProvider>
          </CurrencyProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
