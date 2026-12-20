import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import CheckoutForm from "@/components/booking/CheckoutForm";
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_TRAVELLERS,
} from "@/config/booking";
import { getIcon } from "@/lib/icons";
import { requireUser } from "@/lib/auth/guards";
import { getDisplayCurrency } from "@/lib/currency";
import { parsePriceOverrides } from "@/server/domain/pricing";
import { getTripBySlug } from "@/server/queries/catalog";
import type { CheckoutData } from "@/types/booking";

const ArrowRight = getIcon("ArrowRight");

export const metadata: Metadata = {
  title: "Complete your booking | MGR Global Connect",
  description:
    "Enter traveller details and send your booking request for your MGR Global Connect trip.",
  robots: { index: false, follow: false },
};

const querySchema = z.object({
  departure: z.string().uuid(),
  adults: z.coerce.number().int().min(1).max(MAX_ADULTS),
  children: z.coerce.number().int().min(0).max(MAX_CHILDREN),
});

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const user = await requireUser();

  if (!/^[a-z0-9-]+$/.test(slug)) notFound();

  const rawQuery = await searchParams;
  const parsed = querySchema.safeParse({
    departure: firstParam(rawQuery.departure),
    adults: firstParam(rawQuery.adults),
    children: firstParam(rawQuery.children),
  });

  if (
    !parsed.success ||
    parsed.data.adults + parsed.data.children > MAX_TRAVELLERS
  ) {
    redirect(`/tours/${slug}?booking=invalid`);
  }

  const { departure: departureId, adults, children } = parsed.data;
  const currency = await getDisplayCurrency();
  const result = await getTripBySlug(slug, {
    currency,
    includeSimilar: false,
  });

  if (!result) notFound();

  const departure = result.trip.departures.find(
    (item) => item.id === departureId
  );

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  if (
    !departure ||
    new Date(departure.startDate).getTime() <= todayUtc
  ) {
    redirect(`/tours/${slug}?booking=invalid`);
  }

  const seatsLeft = Math.max(0, departure.seatsTotal - departure.seatsBooked);
  if (seatsLeft === 0) {
    redirect(`/tours/${slug}?booking=soldout`);
  }

  const checkoutData: CheckoutData = {
    trip: {
      id: result.trip.id,
      slug: result.trip.slug,
      title: result.trip.title,
      route: result.trip.route,
      heroImage: result.trip.heroImage,
      countryName: result.trip.country.name,
    },
    departure: {
      id: departure.id,
      startDate: new Date(departure.startDate).toISOString().slice(0, 10),
      seatsLeft,
      seatsTotal: departure.seatsTotal,
      priceOverrides: parsePriceOverrides(departure.priceOverrides),
    },
    prices: result.trip.prices.map((price) => ({
      currency: price.currency,
      adult: price.adult,
      child: price.child,
    })),
    defaultCurrency: currency,
    adults,
    children,
    contact: {
      name: user.fullName ?? user.profile?.full_name ?? "",
      email: user.email ?? user.profile?.email ?? "",
      phone: user.profile?.phone ?? "",
    },
  };

  return (
    <>
      <div className="print:hidden">
        <Header />
      </div>
      <main className="flex-1 bg-cream/40">
        <Container className="py-8 sm:py-10">
          <Link
            href={`/tours/${slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark"
          >
            <ArrowRight size={14} className="rotate-180" />
            Back to trip
          </Link>
          <div className="mt-3">
            <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
              Complete your booking
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-body">
              Tell us who is travelling and we&apos;ll hold your seats while our
              team confirms availability.
            </p>
          </div>
          <div className="mt-6">
            <CheckoutForm data={checkoutData} />
          </div>
        </Container>
      </main>
      <div className="print:hidden">
        <Footer />
      </div>
    </>
  );
}
