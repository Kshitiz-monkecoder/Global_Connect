import Image from "next/image";
import Link from "next/link";
import Container from "@/components/layout/Container";
import TourFlag from "@/components/tours/detail/TourFlag";
import GalleryLightboxButton from "@/components/tours/detail/GalleryLightboxButton";
import WishlistHeart from "@/components/account/WishlistHeart";
import type { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");
const Star = getIcon("Star");
const Images = getIcon("Images");

export default function TourHero({ detail }: { detail: TourDetail }) {
  const galleryImages =
    detail.gallery.length > 0
      ? detail.gallery
      : detail.heroMedia.map((media) => media.image);
  const countryName = detail.breadcrumb[2]?.label ?? detail.flag;

  return (
    <section className="relative overflow-hidden bg-brand-dark">
      <Image
        src={detail.heroImage}
        alt={detail.heroTitle}
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#08111f]/95 via-[#08111f]/60 to-[#08111f]/35" />

      <Container className="relative flex min-h-[440px] flex-col justify-between gap-8 py-6 sm:min-h-[520px] sm:py-8">
        <div className="flex items-start justify-between gap-4">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-white/75">
            {detail.breadcrumb.map((crumb, index) => (
              <span
                key={`${crumb.label}-${index}`}
                className="flex items-center gap-1.5"
              >
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="transition-colors hover:text-white"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-white">{crumb.label}</span>
                )}
                {index < detail.breadcrumb.length - 1 && (
                  <ChevronRight size={12} className="text-white/50" />
                )}
              </span>
            ))}
          </nav>
          <WishlistHeart tripId={detail.id} variant="hero" iconSize={17} />
        </div>

        <div>
          {detail.heroBadge && (
            <span className="inline-flex rounded-md bg-tours-purple px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white">
              {detail.heroBadge}
            </span>
          )}
          <h1 className="mt-4 flex items-center gap-3 font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl">
            {detail.heroTitle}
            <TourFlag
              code={detail.flag}
              label={countryName}
              size={32}
            />
          </h1>
          <p className="mt-3 text-sm text-white/85 sm:text-base">
            {detail.route}
          </p>

          {detail.reviewSummary.reviewCount > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="flex items-center gap-2">
                <span className="flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-bold text-ink">
                  <Star size={12} className="fill-brand-gold text-brand-gold" />
                  {detail.reviewSummary.rating.toFixed(1)}/5
                </span>
                <span className="text-white/85">
                  ({detail.reviewSummary.reviewCount}{" "}
                  {detail.reviewSummary.reviewCount === 1
                    ? "review"
                    : "reviews"}
                  )
                </span>
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5 border-t border-white/15 pt-5 xl:flex-row xl:items-center xl:justify-between">
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {detail.facts.map((fact) => {
              const Icon = getIcon(fact.icon);
              return (
                <li
                  key={fact.label}
                  className="flex items-center gap-2 text-xs font-medium text-white/90"
                >
                  <Icon size={16} className="shrink-0 text-white/80" />
                  {fact.label}
                </li>
              );
            })}
          </ul>

          {galleryImages.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {detail.heroMedia.length > 0 && (
                <div className="flex items-center gap-2">
                  {detail.heroMedia.map((media, index) => (
                    <span
                      key={media.id}
                      className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/30 sm:h-14 sm:w-20"
                    >
                      <Image
                        src={media.image}
                        alt={`${detail.heroTitle} preview ${index + 1}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </span>
                  ))}
                </div>
              )}

              <GalleryLightboxButton
                images={galleryImages}
                title={detail.heroTitle}
                label="View Gallery"
                className="flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-cream"
              >
                <Images size={15} />
                View Gallery
              </GalleryLightboxButton>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
