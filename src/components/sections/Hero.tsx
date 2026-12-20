import { Fragment } from "react";
import Image from "next/image";
import Navbar from "@/components/navigation/Navbar";
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import SearchBox from "@/components/travel/SearchBox";
import type { CountryOption } from "@/components/travel/TravelFields";
import type { HeroSettings, SiteStats } from "@/types/catalog";
import { getI18n } from "@/lib/i18n/server";
import { getIcon } from "@/lib/icons";

const ArrowRight = getIcon("ArrowRight");
const Star = getIcon("Star");

const avatars = [
  "/images/avatars/traveler-1.svg",
  "/images/avatars/traveler-2.svg",
  "/images/avatars/traveler-3.svg",
];

export default async function Hero({
  hero,
  stats,
  countries,
}: {
  hero: HeroSettings;
  stats: SiteStats;
  countries: CountryOption[];
}) {
  const { locale, t } = await getI18n();
  const displayHero =
    locale === "ja"
      ? {
          ...hero,
          eyebrow: t.hero.eyebrow,
          headlineLines: t.hero.headlineLines,
          scriptWord: t.hero.scriptWord,
          subtitle: t.hero.subtitle,
        }
      : hero;
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image
          src={hero.image}
          alt="Traveler sitting on a wooden dock overlooking a mountain lake at golden hour"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-black/5" />
      </div>

      <Container className="relative flex flex-col">
        <Navbar />

        <div className="grid grid-cols-1 items-center gap-10 pb-16 pt-4 lg:grid-cols-[1fr_420px] lg:gap-8 lg:pb-20 lg:pt-8 xl:grid-cols-[1fr_460px]">
          <div className="max-w-xl">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-gold/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-white">
              <Star size={14} className="text-brand-gold-light" fill="currentColor" />
              {displayHero.eyebrow}
            </span>

            <h1 className="font-display text-5xl font-extrabold leading-[1.05] text-white sm:text-6xl lg:text-[4.2rem]">
              {displayHero.headlineLines.map((line, index) => (
                <Fragment key={`${line}-${index}`}>
                  {line}
                  <br />
                </Fragment>
              ))}
              <span className="font-script text-6xl font-bold leading-none text-brand-gold-light sm:text-7xl lg:text-[5rem]">
                {displayHero.scriptWord}
              </span>
            </h1>

            <span className="mt-5 block h-1 w-16 rounded-full bg-brand-gold" />

            <p className="mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
              {displayHero.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Button href="/destinations" variant="gold" size="lg" icon={<ArrowRight size={18} />}>
                {t.hero.exploreDestinations}
              </Button>

              {stats.travelers && (
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-3">
                    {avatars.map((src, i) => (
                      <span
                        key={src}
                        className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-brand-dark"
                        style={{ zIndex: avatars.length - i }}
                      >
                        <Image src={src} alt="" fill sizes="40px" className="object-cover" />
                      </span>
                    ))}
                  </div>
                  <span className="text-sm font-medium text-white/90">
                    {t.hero.trustedBy.replace("{value}", stats.travelers ?? "")}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="w-full lg:justify-self-end">
            <SearchBox countries={countries} />
          </div>
        </div>
      </Container>
    </section>
  );
}
