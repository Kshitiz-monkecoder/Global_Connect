"use client";

import { getIcon } from "@/lib/icons";

const MapPin = getIcon("MapPin");
const Calendar = getIcon("Calendar");
const Users = getIcon("Users");

const fields = [
  {
    id: "destination",
    label: "Destination",
    icon: MapPin,
    placeholder: "Where are you going?",
  },
  {
    id: "check-in",
    label: "Check In",
    icon: Calendar,
    placeholder: "Add dates",
  },
  {
    id: "check-out",
    label: "Check Out",
    icon: Calendar,
    placeholder: "Add dates",
  },
  {
    id: "travellers",
    label: "Travellers",
    icon: Users,
    placeholder: "2 Adults \u00b7 1 Children",
  },
];

/**
 * Full-width search strip that sits across the bottom edge of the hero
 * photograph, matching the reference homepage.
 */
export default function HomeSearchBar() {
  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-xl shadow-black/10 lg:flex-row lg:items-stretch lg:divide-x lg:divide-line"
    >
      {fields.map((field) => (
        <label
          key={field.id}
          className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 border-b border-line px-5 py-4 lg:border-b-0"
        >
          <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-body">
            <field.icon size={14} className="text-brand-gold-dark" />
            {field.label}
          </span>
          <input
            type="text"
            placeholder={field.placeholder}
            className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
          />
        </label>
      ))}

      <div className="p-3">
        <button
          type="submit"
          className="flex h-full w-full items-center justify-center rounded-xl bg-brand-dark px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 lg:w-auto"
        >
          Search Now
        </button>
      </div>
    </form>
  );
}
