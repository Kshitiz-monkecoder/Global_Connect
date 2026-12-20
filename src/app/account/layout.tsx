import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import AccountNav from "@/components/account/AccountNav";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "My account | MGR Global Connect",
  description: "Manage your MGR Global Connect profile, bookings and wishlist.",
  robots: { index: false, follow: false },
};

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();

  return (
    <>
      <div className="print:hidden">
        <Header />
      </div>
      <main className="flex-1 bg-cream/40">
        <Container className="py-8 sm:py-10">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
            <AccountNav />
            <div className="min-w-0">{children}</div>
          </div>
        </Container>
      </main>
      <div className="print:hidden">
        <Footer />
      </div>
    </>
  );
}
