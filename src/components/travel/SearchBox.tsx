"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { features } from "@/config/features";
import {
  CountryField,
  MonthField,
  TravellersPicker,
  type CountryOption,
  type Travellers,
} from "@/components/travel/TravelFields";
import { getIcon } from "@/lib/icons";

const Binoculars = getIcon("Binoculars");
const Hotel = getIcon("Hotel");
const ArrowRight = getIcon("ArrowRight");

const allTabs = [
  { id: "tours", label: "Tours", icon: Binoculars },
  { id: "hotels", label: "Hotels", icon: Hotel },
] as const;

const tabs = allTabs.filter((tab) => tab.id !== "hotels" || features.hotels);

type TabId = (typeof allTabs)[number]["id"];

const submitLabel: Record<TabId, string> = {
  tours: "Search Tours",
  hotels: "Search Hotels",
};

export default function SearchBox({
  countries,
  idPrefix = "home-search",
}: {
  countries: CountryOption[];
  idPrefix?: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("tours");
  const [country, setCountry] = useState("");
  const [month, setMonth] = useState("");
  const [travellers, setTravellers] = useState<Travellers>({
    adults: 2,
    children: 0,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (country) params.set("country", country);
    if (month) params.set("month", month);
    params.set("travellers", String(travellers.adults + travellers.children));
    router.push(`/tours?${params.toString()}`);
  };

  return (
    <div className="w-full rounded-2xl border border-white/10 bg-brand-dark-2/85 p-6 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-7">
      <div className="flex items-center gap-7 border-b border-white/10 pb-4">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative -mb-4 flex items-center gap-2 pb-4 text-sm font-semibold transition-colors ${
                isActive
                  ? "text-brand-gold-light"
                  : "text-white/60 hover:text-white/85"
              }`}
            >
              <tab.icon size={17} />
              {tab.label}
              {isActive && (
                <span className="absolute -bottom-[1px] left-0 h-[2px] w-full bg-brand-gold" />
              )}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
        <CountryField
          id={`${idPrefix}-country`}
          value={country}
          onChange={setCountry}
          countries={countries}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MonthField
            id={`${idPrefix}-month`}
            value={month}
            onChange={setMonth}
          />
          <TravellersPicker
            id={`${idPrefix}-travellers`}
            value={travellers}
            onChange={setTravellers}
          />
        </div>

        <button
          type="submit"
          className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-brand-gold px-6 py-3.5 text-sm font-bold text-brand-dark transition-colors hover:bg-brand-gold-dark"
        >
          {submitLabel[activeTab]}
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-dark/15">
            <ArrowRight size={13} />
          </span>
        </button>
      </form>
    </div>
  );
}
