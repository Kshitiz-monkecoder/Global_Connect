import Link from "next/link";
import {
  PackageFeatureBadge,
  PackagePageContent,
} from "@/types/travel";
import type { TripCardView } from "@/types/catalog";
import { getIcon } from "@/lib/icons";
import PackageHeroBanner from "@/components/travel/PackageHeroBanner";

const ChevronRight = getIcon("ChevronRight");

export default function PackageListingHero({
  content,
  featureBadges,
  banners,
}: {
  content: PackagePageContent;
  featureBadges: PackageFeatureBadge[];
  banners: TripCardView[];
}) {
  const hasBanners = banners.length > 0;

  return (
    <div
      className={`grid grid-cols-1 gap-8 ${
        hasBanners ? "lg:grid-cols-[1fr_1.4fr] lg:items-center lg:gap-10" : ""
      }`}
    >
      <div className="flex flex-col gap-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-body">
          <Link href="/" className="hover:text-brand-dark">
            Home
          </Link>
          <ChevronRight size={12} />
          <span className="text-ink">{content.breadcrumbLabel}</span>
        </nav>

        <div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl">
            <span className="bg-gradient-to-r from-brand-gold-dark to-brand-dark bg-clip-text text-transparent">
              {content.titleLine1}
            </span>
            <br />
            <span className="text-ink">{content.titleLine2}</span>
          </h1>
          <p className="mt-3 text-sm text-body sm:text-base">{content.subtitle}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {featureBadges.map((badge) => {
            const Icon = getIcon(badge.icon);
            return (
              <div key={badge.id} className="flex flex-col items-center gap-2 text-center">
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full ${badge.accent}`}
                >
                  <Icon size={20} />
                </span>
                <div>
                  <p className="text-xs font-bold text-ink">{badge.title}</p>
                  <p className="text-[11px] text-body">{badge.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {hasBanners && <PackageHeroBanner banners={banners} />}
    </div>
  );
}
