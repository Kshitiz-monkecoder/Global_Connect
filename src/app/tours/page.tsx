import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import PackageListingHero from "@/components/sections/PackageListingHero";
import PackageBrowser from "@/components/sections/PackageBrowser";
import PackageSidebar from "@/components/sections/PackageSidebar";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import { getIcon } from "@/lib/icons";
import {
  defaultPackagePageContent,
  packageFeatureBadges,
  packageFilters,
  packageTrustStrip,
  superSellerBanners,
  superSellerPackages,
  whyBookPoints,
} from "@/data/site";

const Search = getIcon("Search");

export const metadata: Metadata = {
  title: "Holiday Packages | Global Connect",
  description:
    "Browse handpicked holiday packages from around the world. Filter by type, compare prices and ratings, and book your next trip with Global Connect.",
};

export default function ToursPage() {
  const content = defaultPackagePageContent;

  return (
    <>
      <Header />

      <main className="flex-1 bg-cream-dark">
        <div className="bg-white py-4 shadow-sm">
          <Container>
            <label className="flex w-full items-center gap-3 rounded-full border border-line bg-cream px-5 py-3">
              <Search size={17} className="shrink-0 text-body" />
              <input
                type="text"
                placeholder="Where would you like to go? Type City, Country, Theme, Tours..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
              />
            </label>
          </Container>
        </div>

        <div className="py-8 sm:py-10">
          <Container>
            <PackageListingHero
              content={content}
              featureBadges={packageFeatureBadges}
              banners={superSellerBanners}
            />
          </Container>

          <Container className="mt-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-8">
              <PackageBrowser
                filters={packageFilters}
                packages={superSellerPackages}
              />
              <PackageSidebar
                breadcrumbLabel={content.breadcrumbLabel}
                whyBookPoints={whyBookPoints}
              />
            </div>
          </Container>

          <Container className="mt-8">
            <PackageTrustStrip points={packageTrustStrip} />
          </Container>
        </div>
      </main>

      <Footer />
    </>
  );
}
