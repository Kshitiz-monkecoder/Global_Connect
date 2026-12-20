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

export const metadata: Metadata = {
  title: "Global Connect | Explore Beyond Limits",
  description:
    "Handpicked journeys to the world's most breathtaking places. Discover tours, destinations and experiences with Global Connect.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [currency, wishlistIds, settings] = await Promise.all([
    getDisplayCurrency(),
    getWishlistIdsForCurrentUser(),
    getSiteSettings(),
  ]);

  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${poppins.variable} ${script.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream text-ink font-sans">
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
      </body>
    </html>
  );
}
