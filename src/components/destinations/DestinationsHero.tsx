"use client";

import Image from "next/image";
import Container from "@/components/layout/Container";
import { getIcon } from "@/lib/icons";

const MapPin = getIcon("MapPin");
const Calendar = getIcon("Calendar");
const Users = getIcon("Users");
const ArrowRight = getIcon("ArrowRight");

export default function DestinationsHero() {
  return (
    <section className="relative overflow-hidden">
      <Image
        src="/images/hero-boat.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#08111f]/90 via-[#08111f]/70 to-[#08111f]/45" />

      <Container className="relative py-10 sm:py-12">
        <h1 className="font-display text-4xl font-extrabold text-white sm:text-5xl">
          Destinations
        </h1>
        <p className="mt-3 text-base text-white/85">
          Handpicked destinations for every kind of traveler
        </p>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-8 flex flex-col overflow-hidden rounded-2xl bg-white shadow-xl shadow-black/25 lg:flex-row lg:items-stretch lg:divide-x lg:divide-line"
        >
          <label className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">
            <MapPin size={19} className="shrink-0 text-tours-purple" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-body">
                Destination
              </span>
              <input
                type="text"
                placeholder="Where would you like to go?"
                className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
              />
            </span>
          </label>

          <label className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">
            <Calendar size={19} className="shrink-0 text-tours-purple" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-body">
                Travel Date
              </span>
              <input
                type="text"
                placeholder="Select Date"
                className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
              />
            </span>
          </label>

          <label className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">
            <Users size={19} className="shrink-0 text-tours-purple" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-body">
                Travellers &amp; Room
              </span>
              <input
                type="text"
                defaultValue="2 Adults &middot; 0 Child"
                readOnly
                className="w-full bg-transparent text-sm text-ink focus:outline-none"
              />
            </span>
          </label>

          <div className="p-3">
            <button
              type="submit"
              className="flex h-full w-full items-center justify-center gap-2 rounded-xl bg-tours-purple px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-tours-purple-dark lg:w-auto"
            >
              Search Destinations
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </Container>
    </section>
  );
}
