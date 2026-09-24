import Image from "next/image";
import { featuredPackage } from "@/data/admin";
import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");
const Check = getIcon("Check");
const ArrowRight = getIcon("ArrowRight");

/** Promoted package banner shown above the packages grid. */
export default function FeaturedPackage() {
  const pkg = featuredPackage;

  return (
    <div className="relative min-h-[240px] overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
      <Image
        src={pkg.image}
        alt={pkg.title}
        fill
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-dark/95 via-brand-dark/80 to-brand-dark/35" />

      <div className="relative z-10 flex h-full flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-gold-light ring-1 ring-white/20 backdrop-blur">
            <Star size={12} className="fill-brand-gold-light text-brand-gold-light" />
            Featured Package
          </span>

          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">
            Popular This Season
          </p>

          <h2 className="mt-1.5 font-sans text-2xl font-bold sm:text-3xl">
            {pkg.title}
          </h2>
          <p className="mt-1.5 text-sm text-white/80">{pkg.location}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {pkg.inclusions.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 ring-1 ring-white/15"
              >
                <Check size={13} className="text-brand-gold-light" />
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 text-white lg:items-end">
          <div className="flex items-baseline gap-2">
            <span className="font-sans text-3xl font-bold">{pkg.price}</span>
            <span className="text-sm text-white/60 line-through">
              {pkg.originalPrice}
            </span>
          </div>
          <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white">
            {pkg.discount}
          </span>
          <button
            type="button"
            className="mt-1 inline-flex items-center gap-2 rounded-xl bg-brand-gold px-4 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-gold-dark"
          >
            View Details
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
