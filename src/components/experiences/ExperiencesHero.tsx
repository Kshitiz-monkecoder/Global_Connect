"use client";

import Image from "next/image";
import Link from "next/link";
import Container from "@/components/layout/Container";
import { tourImages } from "@/data/tourImages";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");
const SlidersHorizontal = getIcon("SlidersHorizontal");
const MapPin = getIcon("MapPin");
const Calendar = getIcon("Calendar");
const ArrowRight = getIcon("ArrowRight");

const fields = [
  {
    id: "type",
    label: "Experience Type",
    icon: SlidersHorizontal,
    placeholder: "Adventure, Culinary, Wellness\u2026",
  },
  {
    id: "destination",
    label: "Destination",
    icon: MapPin,
    placeholder: "Where would you like to go?",
  },
  {
    id: "date",
    label: "Travel Date",
    icon: Calendar,
    placeholder: "Select Date",
  },
];

export default function ExperiencesHero() {
  return (
    <section className="relative overflow-hidden">
      <Image
        src={tourImages.santoriniCliff}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#08111f]/90 via-[#08111f]/70 to-[#08111f]/45" />

      <Container className="relative py-10 sm:py-12">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-medium text-white/80"
        >
          <Link href="/" className="transition-colors hover:text-white">
            Home
          </Link>
          <ChevronRight size={13} />
          <span className="text-white">Experiences</span>
        </nav>

        <h1 className="mt-4 font-display text-4xl font-extrabold text-white sm:text-5xl">
          Experiences
        </h1>
        <p className="mt-3 text-base text-white/85">
          Unforgettable things to do &mdash; safaris, reef dives, food trails and
          scenic rail journeys, all handpicked
        </p>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-8 flex flex-col overflow-hidden rounded-2xl bg-white shadow-xl shadow-black/25 lg:flex-row lg:items-stretch lg:divide-x lg:divide-line"
        >
          {fields.map((field) => (
            <label
              key={field.id}
              className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5"
            >
              <field.icon size={19} className="shrink-0 text-brand-gold-dark" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-body">
                  {field.label}
                </span>
                <input
                  type="text"
                  placeholder={field.placeholder}
                  className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
                />
              </span>
            </label>
          ))}

          <div className="p-3">
            <button
              type="submit"
              className="flex h-full w-full items-center justify-center gap-2 rounded-xl bg-brand-dark px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 lg:w-auto"
            >
              Find Experiences
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </Container>
    </section>
  );
}
