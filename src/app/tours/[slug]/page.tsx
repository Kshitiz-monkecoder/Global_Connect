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
import { packageTrustStrip } from "@/data/site";
import { getCurrentUser } from "@/lib/auth/guards";
import { getDisplayCurrency } from "@/lib/currency";
import { getPublicEnv } from "@/lib/env";
import { getI18n } from "@/lib/i18n/server";
import { toTourDetail } from "@/lib/tours/detail";
import { getSiteSetting, getTripBySlug } from "@/server/queries/catalog";
import { getTripTranslation } from "@/server/queries/trip-translations";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTripBySlug(slug, {
    currency: "INR",
    includeSimilar: false,
  });

  if (!result || result.trip.status !== "PUBLISHED") {
    return { title: "Trip not found | MGR Global Connect" };
  }

  const trip = result.trip;
  const { siteUrl } = getPublicEnv();
  const base = siteUrl ? siteUrl.replace(/\/$/, "") : null;
  const canonical = base ? `${base}/tours/${trip.slug}` : undefined;
  const imageUrl = base
    ? new URL(trip.heroImage, `${base}/`).toString()
    : trip.heroImage;

  return {
    title: `${trip.title} | MGR Global Connect`,
    description: trip.summary,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      title: trip.title,
      description: trip.summary,
      type: "website",
      ...(canonical ? { url: canonical } : {}),
      images: [{ url: imageUrl, alt: trip.title }],
    },
  };
}

export default async function TourDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const previewParam = Array.isArray(query.preview)
    ? query.preview[0]
    : query.preview;
  const previewRequested = previewParam === "1";
  const bookingNoticeParam = Array.isArray(query.booking)
    ? query.booking[0]
    : query.booking;

  const [user, currency] = await Promise.all([
    getCurrentUser(),
    getDisplayCurrency(),
  ]);

  const allowUnpublished = previewRequested && user?.role === "admin";

  const [result, contactRaw] = await Promise.all([
    getTripBySlug(slug, { currency, includeUnpublished: allowUnpublished }),
    getSiteSetting<unknown>("contact"),
  ]);

  if (!result) notFound();

  const isPreview =
    allowUnpublished && result.trip.status !== "PUBLISHED";

  const contact =
    contactRaw && typeof contactRaw === "object" && !Array.isArray(contactRaw)
      ? (contactRaw as Record<string, unknown>)
      : null;

  const { locale, t } = await getI18n();
  const translation =
    locale === "ja" ? await getTripTranslation(result.trip.id, "ja") : null;

  const detail = toTourDetail(result.trip, {
    currency,
    locale,
    translation,
    needHelp: {
      phone: typeof contact?.phone === "string" ? contact.phone : undefined,
      hours: typeof contact?.hours === "string" ? contact.hours : undefined,
    },
  });

  return (
    <>
      <Header />

      {isPreview && (
        <div className="border-y border-amber-300 bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">
          Preview &mdash; not visible to the public
        </div>
      )}

      <main className="flex-1 bg-white">
        {detail.translationMissing && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800">
            {t.trip.englishOnlyNotice}
          </div>
        )}
        <TourHero detail={detail} />

        <Container className="py-8 sm:py-10">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
            <div className="flex min-w-0 flex-col gap-9">
              <TourOverview detail={detail} />
              <TourItinerary detail={detail} />
            </div>
            <TourSidebar
              detail={detail}
              isAuthenticated={Boolean(user)}
              bookingNotice={bookingNoticeParam}
            />
          </div>
        </Container>

        <Container className="pb-12">
          <div className="flex flex-col gap-10">
            <TourInclusions detail={detail} />
            <TourGallery detail={detail} />
            <TourReviews detail={detail} />
            <TourFaq detail={detail} />
            <SimilarTours
              trips={result.similarTrips}
              currentSlug={detail.slug}
            />
            <PackageTrustStrip points={packageTrustStrip} />
          </div>
        </Container>
      </main>

      <Footer />
    </>
  );
}
