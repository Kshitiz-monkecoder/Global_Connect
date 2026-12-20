"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { WhyBookPoint } from "@/types/travel";
import { MONTHS } from "@/lib/trips/filters";
import { getIcon } from "@/lib/icons";
import {
  defaultContactSettings,
  type ContactSettings,
} from "@/lib/site-settings";

const MapPin = getIcon("MapPin");
const Calendar = getIcon("Calendar");
const UserRound = getIcon("UserRound");
const Phone = getIcon("Phone");
const Headphones = getIcon("Headphones");
const ChevronDown = getIcon("ChevronDown");

export default function PackageSidebar({
  breadcrumbLabel,
  whyBookPoints,
  contact = defaultContactSettings,
}: {
  breadcrumbLabel: string;
  whyBookPoints: WhyBookPoint[];
  contact?: ContactSettings;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [month, setMonth] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    const trimmed = query.trim();
    if (trimmed) params.set("q", trimmed);
    if (month) params.set("month", month);
    const queryString = params.toString();
    router.push(queryString ? `/tours?${queryString}` : "/tours");
  };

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

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <span className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-3">
            <MapPin size={16} className="shrink-0 text-body" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Where do you want to go?"
              aria-label="Search destinations or trips"
              className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
            />
          </span>

          <span className="relative flex items-center gap-2 rounded-xl border border-line px-3.5 py-3">
            <Calendar size={16} className="shrink-0 text-body" />
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              aria-label="Travel month"
              className="w-full appearance-none bg-transparent pr-5 text-sm text-ink focus:outline-none"
            >
              <option value="">Any month</option>
              {MONTHS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3.5 text-body"
            />
          </span>

          <div className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-3 text-left">
            <UserRound size={16} className="shrink-0 text-body" />
            <span className="flex flex-col leading-tight">
              <span className="text-[11px] text-body">Travellers &amp; Room</span>
              <span className="text-sm text-ink">2 Adults &middot; 0 Children &middot; 1 Room</span>
            </span>
          </div>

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
            {contact.phone ? (
              <a
                href={`tel:${contact.phone.replace(/[^0-9+]/g, "")}`}
                className="block text-base font-bold text-ink"
              >
                {contact.phone}
              </a>
            ) : (
              <span className="block text-base font-bold text-ink">
                Contact our team
              </span>
            )}
            {contact.hours && <p className="text-xs text-body">{contact.hours}</p>}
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
