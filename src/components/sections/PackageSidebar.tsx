"use client";

import { WhyBookPoint } from "@/types/travel";
import { getIcon } from "@/lib/icons";
import { siteConfig } from "@/data/site";

const MapPin = getIcon("MapPin");
const Calendar = getIcon("Calendar");
const UserRound = getIcon("UserRound");
const Phone = getIcon("Phone");
const Headphones = getIcon("Headphones");

export default function PackageSidebar({
  breadcrumbLabel,
  whyBookPoints,
}: {
  breadcrumbLabel: string;
  whyBookPoints: WhyBookPoint[];
}) {
  return (
    <aside className="flex flex-col gap-5">
      <div className="rounded-2xl bg-gradient-to-br from-brand-dark/5 to-brand-gold/10 p-5">
        <h3 className="font-display text-base font-bold text-ink">
          Why book {breadcrumbLabel}?
        </h3>
        <ul className="mt-4 flex flex-col gap-3">
          {whyBookPoints.map((point) => {
            const Icon = getIcon(point.icon);
            return (
              <li key={point.id} className="flex items-center gap-3 text-sm text-body">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-dark shadow-sm">
                  <Icon size={15} />
                </span>
                {point.text}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h3 className="font-display text-base font-bold text-ink">Find Your Perfect Package</h3>

        <form onSubmit={(e) => e.preventDefault()} className="mt-4 flex flex-col gap-3">
          <span className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-3">
            <MapPin size={16} className="shrink-0 text-body" />
            <input
              type="text"
              placeholder="Where do you want to go?"
              className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
            />
          </span>

          <span className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-3">
            <Calendar size={16} className="shrink-0 text-body" />
            <input
              type="text"
              placeholder="Select Date"
              className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
            />
          </span>

          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-3 text-left"
          >
            <UserRound size={16} className="shrink-0 text-body" />
            <span className="flex flex-col leading-tight">
              <span className="text-[11px] text-body">Travellers &amp; Room</span>
              <span className="text-sm text-ink">2 Adults &middot; 0 Children &middot; 1 Room</span>
            </span>
          </button>

          <button
            type="submit"
            className="mt-1 flex items-center justify-center rounded-xl bg-gradient-to-r from-brand-dark to-brand-gold-dark px-6 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
          >
            Search Packages
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <p className="text-sm">
            <span className="font-bold text-ink">Need Help? </span>
            <span className="text-body">Talk to our travel expert</span>
          </p>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream-dark text-brand-dark">
            <UserRound size={20} />
          </span>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold-dark">
            <Phone size={16} />
          </span>
          <div>
            <a href={`tel:${siteConfig.phone}`} className="block text-base font-bold text-ink">
              1800-123-4567
            </a>
            <p className="text-xs text-body">Mon-Sun | 9 AM - 9 PM</p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-body">
          <Headphones size={14} className="text-brand-dark" />
          24x7 support across chat, call &amp; email.
        </div>
      </div>
    </aside>
  );
}
