import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ActivitiesExplorer from "@/components/activities/ActivitiesExplorer";
import { getActivities } from "@/server/queries/activities";
import { localizedPath } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");
const Globe = getIcon("Globe");
const MapPin = getIcon("MapPin");
const Compass = getIcon("Compass");

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");
  return {
    title: `${t.activities.title} | MGR Global Connect`,
    description: t.activities.subtitle,
    alternates: {
      canonical: `${siteUrl}/activities`,
      languages: {
        en: `${siteUrl}/activities`,
        ja: `${siteUrl}/ja/activities`,
        "x-default": `${siteUrl}/activities`,
      },
    },
    openGraph: {
      title: `${t.activities.title} | MGR Global Connect`,
      description: t.activities.subtitle,
      url: "/activities",
      type: "website",
    },
  };
}

export default async function ActivitiesPage() {
  const [activities, { locale, t }] = await Promise.all([
    getActivities(),
    getI18n(),
  ]);
  const ta = t.activities;
  const tripCount = new Set(activities.map((item) => item.trip.slug)).size;
  const countryCount = new Set(
    activities.map((item) => item.trip.countryName)
  ).size;
  const heroImage =
    activities[0]?.image ?? "/images/hero-boat.jpg";

  return (
    <>
      <Header />

      <main className="flex-1 bg-cream">
        <section className="relative overflow-hidden bg-brand-dark text-white">
          <div className="absolute inset-0">
            <Image
              src={heroImage}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-dark via-brand-dark/95 to-brand-dark/55" />
            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-gold/20 blur-3xl" />
            <div className="absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
          </div>

          <Container className="relative py-16 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-brand-gold/50 bg-white/5 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-gold-light backdrop-blur">
                  <Star size={13} fill="currentColor" />
                  {ta.eyebrow}
                </span>
                <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] text-balance sm:text-5xl lg:text-[3.4rem]">
                  {ta.title}
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80">
                  {ta.subtitle}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a
                    href="#activities"
                    className="inline-flex items-center gap-2 rounded-full bg-brand-gold px-6 py-3 text-sm font-bold text-brand-dark shadow-lg shadow-black/20 transition-transform hover:-translate-y-0.5"
                  >
                    <Compass size={16} />
                    {ta.explore}
                  </a>
                  <Link
                    href={localizedPath(locale, "/tours")}
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/15"
                  >
                    {t.nav.tours}
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
                {[
                  {
                    label: ta.statsActivities,
                    value: activities.length,
                    icon: Star,
                  },
                  { label: ta.statsTrips, value: tripCount, icon: Globe },
                  {
                    label: ta.statsCountries,
                    value: countryCount,
                    icon: MapPin,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-md lg:px-5 lg:py-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/20 text-brand-gold-light">
                      <stat.icon size={18} />
                    </span>
                    <div>
                      <p className="font-display text-2xl font-extrabold leading-none">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/65">
                        {stat.label}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Container>
        </section>

        <div id="activities">
          <Container>
            <ActivitiesExplorer activities={activities} />
          </Container>
        </div>
      </main>

      <Footer />
    </>
  );
}
