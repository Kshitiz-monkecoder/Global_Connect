import Image from "next/image";
import Link from "next/link";
import Price from "@/components/currency/Price";
import type { CountryView } from "@/types/catalog";

export default function DestinationCard({
  destination,
  href,
  ctaLabel,
}: {
  destination: CountryView;
  href: string;
  ctaLabel?: string;
}) {
  return (
    <Link
      href={href}
      className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-2xl bg-brand-dark text-white shadow-sm ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lg sm:min-h-[320px]"
    >
      <Image
        src={destination.cardImage}
        alt={destination.name}
        fill
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/95 via-brand-dark/45 to-transparent" />

      <div className="relative z-10 flex flex-col gap-3 p-5 sm:p-6">
        <div>
          <h3 className="font-display text-2xl font-bold text-white">
            {destination.name}
          </h3>
          <p className="mt-1 max-w-md text-sm text-white/80">
            {destination.tagline}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-white/85">
            {destination.tripCount} trips
            {destination.startingPrice !== null && (
              <>
                {" "}
                &middot; from{" "}
                <Price
                  amount={destination.startingPrice}
                  currency={destination.currency}
                  className="font-semibold text-white"
                />
              </>
            )}
          </p>
          <span className="rounded-full bg-brand-gold px-4 py-2 text-xs font-bold text-brand-dark transition-colors group-hover:bg-brand-gold-dark">
            {ctaLabel ?? `Explore ${destination.name}`}
          </span>
        </div>
      </div>
    </Link>
  );
}
