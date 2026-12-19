import Image from "next/image";
import Link from "next/link";
import { TourTheme } from "@/types/travel";

export default function ThemeCard({ theme }: { theme: TourTheme }) {
  return (
    <Link
      href={`/tours?theme=${encodeURIComponent(theme.label)}`}
      className="group flex w-[136px] shrink-0 snap-start flex-col gap-2.5 sm:w-[150px]"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-cream-dark ring-1 ring-black/5">
        <Image
          src={theme.image}
          alt={theme.label}
          fill
          sizes="150px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div>
        <h3 className="font-display text-sm font-semibold leading-snug text-ink">
          {theme.label}
        </h3>
        <p className="mt-0.5 text-xs text-body">
          {theme.tourCount} {theme.tourCount === 1 ? "Trip" : "Trips"}
        </p>
      </div>
    </Link>
  );
}
