import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import TourHero from "@/components/tours/detail/TourHero";
import TourOverview from "@/components/tours/detail/TourOverview";
import TourItinerary from "@/components/tours/detail/TourItinerary";
import TourSidebar from "@/components/tours/detail/TourSidebar";
import TourInclusions from "@/components/tours/detail/TourInclusions";
import TourGallery from "@/components/tours/detail/TourGallery";
import TourReviews from "@/components/tours/detail/TourReviews";
import TourFaq from "@/components/tours/detail/TourFaq";
import SimilarTours from "@/components/tours/detail/SimilarTours";
import PackageTrustStrip from "@/components/sections/PackageTrustStrip";
import {
  allTourPackages,
  defaultTourDetail,
  packageTrustStrip,
  tourDetails,
} from "@/data/site";
import type { TourDetail, TourPackage } from "@/types/travel";

function resolveTourDetail(pkg: TourPackage): TourDetail {
  const authored = tourDetails[pkg.id];
  if (authored) {
    return authored;
  }

  return {
    ...defaultTourDetail,
    heroTitle: pkg.title,
    flag: "",
    breadcrumb: [
      { label: "Home", href: "/" },
      { label: "Holiday Packages", href: "/tours" },
      { label: pkg.title },
    ],
    aboutHeading: `About ${pkg.title} Tour Package`,
  };
}

export function generateStaticParams() {
  return allTourPackages.map((pkg) => ({ id: pkg.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const pkg = allTourPackages.find((item) => item.id === id);
  if (!pkg) {
    return { title: "Tour not found | Global Connect" };
  }
  const detail = resolveTourDetail(pkg);
  return {
    title: `${detail.heroTitle} Tour Package | Global Connect`,
    description: detail.about,
  };
}

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pkg = allTourPackages.find((item) => item.id === id);

  if (!pkg) {
    notFound();
  }

  const detail = resolveTourDetail(pkg);

  return (
    <>
      <Header />

      <main className="flex-1 bg-white">
        <TourHero detail={detail} pkg={pkg} />

        <Container className="py-8 sm:py-10">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
            <div className="flex min-w-0 flex-col gap-9">
              <TourOverview detail={detail} />
              <TourItinerary detail={detail} />
            </div>
            <TourSidebar detail={detail} pkg={pkg} />
          </div>
        </Container>

        <Container className="pb-12">
          <div className="flex flex-col gap-10">
            <TourInclusions detail={detail} />
            <TourGallery images={detail.gallery} />
            <TourReviews detail={detail} />
            <TourFaq detail={detail} />
            <SimilarTours packages={allTourPackages} currentId={pkg.id} />
            <PackageTrustStrip points={packageTrustStrip} />
          </div>
        </Container>
      </main>

      <Footer />
    </>
  );
}
