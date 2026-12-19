"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Container from "@/components/layout/Container";
import {
  CountryField,
  MonthField,
  TravellersPicker,
  type CountryOption,
  type Travellers,
} from "@/components/travel/TravelFields";
import { getIcon } from "@/lib/icons";

const ArrowRight = getIcon("ArrowRight");

export default function DestinationsHero({
  countries,
}: {
  countries: CountryOption[];
}) {
  const router = useRouter();
  const [country, setCountry] = useState("");
  const [month, setMonth] = useState("");
  const [travellers, setTravellers] = useState<Travellers>({
    adults: 2,
    children: 0,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (month) params.set("month", month);
    params.set("travellers", String(travellers.adults + travellers.children));
    const query = params.toString();
    const path = country ? `/destinations/${country}` : "/tours";
    router.push(query ? `${path}?${query}` : path);
  };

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
          onSubmit={handleSubmit}
          className="mt-8 flex flex-col rounded-2xl bg-white shadow-xl shadow-black/25 lg:flex-row lg:items-stretch lg:divide-x lg:divide-line"
        >
          <CountryField
            id="destinations-hero-country"
            value={country}
            onChange={setCountry}
            countries={countries}
            variant="light"
            label="Destination"
          />

          <MonthField
            id="destinations-hero-month"
            value={month}
            onChange={setMonth}
            variant="light"
            label="Travel Month"
          />

          <TravellersPicker
            id="destinations-hero-travellers"
            value={travellers}
            onChange={setTravellers}
            variant="light"
            label="Travellers"
          />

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
