import Image from "next/image";
import Link from "next/link";
import Price from "@/components/currency/Price";
import type { OfferView } from "@/types/catalog";

export default function OfferCard({ offer }: { offer: OfferView }) {
  const location = offer.subtitle ?? offer.countryName ?? offer.route ?? "";
  const original =
    offer.price !== null &&
    offer.originalPrice !== null &&
    offer.originalPrice > offer.price
      ? offer.originalPrice
      : null;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="relative h-44 w-full shrink-0">
        <Image
          src={offer.image}
          alt={offer.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 320px"
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <h3 className="font-display text-base font-semibold leading-snug text-ink">
            {offer.title}
          </h3>
          <p className="mt-1 text-xs text-body">{location}</p>
        </div>
        <div className="flex items-end justify-between gap-3">
          {offer.price !== null ? (
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-body">
                Starting From
              </span>
              <div className="flex flex-wrap items-baseline gap-2">
                <Price
                  amount={offer.price}
                  currency={offer.currency}
                  className="font-display text-lg font-bold text-brand-dark"
                />
                {original !== null && (
                  <Price
                    amount={original}
                    currency={offer.currency}
                    className="text-xs text-body line-through"
                  />
                )}
              </div>
              <span className="block text-[10px] text-body">
                T&amp;C applies
              </span>
            </div>
          ) : (
            <span />
          )}
          <Link
            href={offer.href}
            className="shrink-0 whitespace-nowrap rounded-lg bg-brand-dark px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-dark-2"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
