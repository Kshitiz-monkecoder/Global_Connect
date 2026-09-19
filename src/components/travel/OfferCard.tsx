import Image from "next/image";
import Link from "next/link";
import { TravelOffer } from "@/types/travel";

export default function OfferCard({ offer }: { offer: TravelOffer }) {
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
          <p className="mt-1 text-xs text-body">{offer.location}</p>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-body">
              Starting From
            </span>
            <span className="font-display block text-lg font-bold text-brand-dark">
              &#8377;{offer.price}
            </span>
            <span className="block text-[10px] text-body">T&amp;C applies</span>
          </div>
          <Link
            href="/tours/theme/super-seller"
            className="shrink-0 whitespace-nowrap rounded-lg bg-brand-dark px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-dark-2"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
