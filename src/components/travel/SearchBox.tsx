"use client";

import { useState } from "react";
import { getIcon } from "@/lib/icons";
import { features } from "@/config/features";

const Binoculars = getIcon("Binoculars");
const Hotel = getIcon("Hotel");
const Search = getIcon("Search");
const Calendar = getIcon("Calendar");
const ChevronDown = getIcon("ChevronDown");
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

export default function SearchBox() {
  const [activeTab, setActiveTab] = useState<TabId>("tours");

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
              className={`relative flex items-center gap-2 pb-4 -mb-4 text-sm font-semibold transition-colors ${
                isActive ? "text-brand-gold-light" : "text-white/60 hover:text-white/85"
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

      <form onSubmit={(e) => e.preventDefault()} className="mt-5 flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-white/85">Where to?</span>
          <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <input
              type="text"
              placeholder="Search destinations"
              className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
            />
            <Search size={17} className="shrink-0 text-white/50" />
          </span>
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-white/85">Check In</span>
            <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <input
                type="text"
                placeholder="Select date"
                className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
              />
              <Calendar size={16} className="shrink-0 text-white/50" />
            </span>
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-white/85">Check Out</span>
            <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <input
                type="text"
                placeholder="Select date"
                className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
              />
              <Calendar size={16} className="shrink-0 text-white/50" />
            </span>
          </label>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-white/85">Travelers</span>
          <button
            type="button"
            className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left"
          >
            <span className="text-sm text-white">2 Adults &middot; 0 Children</span>
            <ChevronDown size={16} className="shrink-0 text-white/50" />
          </button>
        </label>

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
