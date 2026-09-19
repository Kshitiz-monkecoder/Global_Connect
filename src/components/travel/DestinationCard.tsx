import Image from "next/image";
import Link from "next/link";
import { Destination } from "@/types/travel";

export default function DestinationCard({
  destination,
  href = "/tours",
  showRegion = false,
}: {
  destination: Destination;
  href?: string;
  showRegion?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          src={destination.image}
          alt={destination.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col gap-0.5 px-3.5 py-3">
        <h3 className="font-display text-sm font-semibold text-ink">
          {destination.name}
        </h3>
        <p className="text-xs text-body">
          {showRegion && `${destination.region} \u00b7 `}
          {destination.tourCount}+ Tours
        </p>
      </div>
    </Link>
  );
}
