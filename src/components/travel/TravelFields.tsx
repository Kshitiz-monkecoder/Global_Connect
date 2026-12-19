"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MONTHS } from "@/lib/trips/filters";
import { getIcon } from "@/lib/icons";

const MapPin = getIcon("MapPin");
const Calendar = getIcon("Calendar");
const Users = getIcon("Users");
const ChevronDown = getIcon("ChevronDown");
const Minus = getIcon("Minus");
const Plus = getIcon("Plus");

export interface CountryOption {
  slug: string;
  name: string;
}

export interface Travellers {
  adults: number;
  children: number;
}

type Variant = "dark" | "light";

function countLabel(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function CountryField({
  id,
  value,
  onChange,
  countries,
  variant = "dark",
  label = "Country",
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  countries: CountryOption[];
  variant?: Variant;
  label?: string;
}) {
  const light = variant === "light";

  if (light) {
    return (
      <label className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">
        <MapPin size={19} className="shrink-0 text-tours-purple" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-body">
            {label}
          </span>
          <span className="relative mt-0.5 block">
            <select
              id={id}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              className="w-full appearance-none bg-transparent pr-5 text-sm text-ink focus:outline-none"
            >
              <option value="">Any destination</option>
              {countries.map((country) => (
                <option key={country.slug} value={country.slug}>
                  {country.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-body"
            />
          </span>
        </span>
      </label>
    );
  }

  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/85">{label}</span>
      <span className="relative flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
        <MapPin size={16} className="shrink-0 text-white/50" />
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none bg-transparent pr-5 text-sm text-white focus:outline-none [&>option]:bg-white [&>option]:text-ink"
        >
          <option value="">Any destination</option>
          {countries.map((country) => (
            <option key={country.slug} value={country.slug}>
              {country.name}
            </option>
          ))}
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3 text-white/50"
        />
      </span>
    </label>
  );
}

export function MonthField({
  id,
  value,
  onChange,
  variant = "dark",
  label = "Travel month",
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  variant?: Variant;
  label?: string;
}) {
  const light = variant === "light";

  if (light) {
    return (
      <label className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">
        <Calendar size={19} className="shrink-0 text-tours-purple" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-body">
            {label}
          </span>
          <span className="relative mt-0.5 block">
            <select
              id={id}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              className="w-full appearance-none bg-transparent pr-5 text-sm text-ink focus:outline-none"
            >
              <option value="">Any month</option>
              {MONTHS.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-body"
            />
          </span>
        </span>
      </label>
    );
  }

  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/85">{label}</span>
      <span className="relative flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
        <Calendar size={16} className="shrink-0 text-white/50" />
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none bg-transparent pr-5 text-sm text-white focus:outline-none [&>option]:bg-white [&>option]:text-ink"
        >
          <option value="">Any month</option>
          {MONTHS.map((month) => (
            <option key={month} value={month}>
              {month}
            </option>
          ))}
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3 text-white/50"
        />
      </span>
    </label>
  );
}

export function TravellersPicker({
  id,
  value,
  onChange,
  variant = "dark",
  label = "Travellers",
}: {
  id: string;
  value: Travellers;
  onChange: (value: Travellers) => void;
  variant?: Variant;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const light = variant === "light";

  useEffect(() => {
    if (!open) return;

    const handlePointer = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const summary = `${countLabel(value.adults, "Adult", "Adults")} \u00b7 ${countLabel(
    value.children,
    "Child",
    "Children"
  )}`;

  const adjust = (key: "adults" | "children", delta: number) => {
    const next = Math.max(
      key === "adults" ? 1 : 0,
      Math.min(key === "adults" ? 9 : 8, value[key] + delta)
    );
    onChange({ ...value, [key]: next });
  };

  const trigger = light ? (
    <span className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">
      <Users size={19} className="shrink-0 text-tours-purple" />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-body">
          {label}
        </span>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
          className="mt-0.5 flex w-full items-center justify-between gap-2 bg-transparent text-left text-sm text-ink focus:outline-none"
        >
          {summary}
          <ChevronDown size={15} className="shrink-0 text-body" />
        </button>
      </span>
    </span>
  ) : (
    <span className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/85">{label}</span>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left"
      >
        <span className="text-sm text-white">{summary}</span>
        <ChevronDown size={16} className="shrink-0 text-white/50" />
      </button>
    </span>
  );

  return (
    <div
      ref={containerRef}
      className={light ? "relative min-w-0 flex-1" : "relative"}
    >
      {trigger}

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Travellers"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-line bg-white p-4 text-ink shadow-2xl"
        >
          <div className="flex flex-col gap-4">
            {(
              [
                ["adults", "Adults", "Adult", 1],
                ["children", "Children", "Child", 0],
              ] as const
            ).map(([key, plural, singular, min]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-sm font-semibold">
                    {plural}
                  </span>
                  <span className="block text-xs text-body">
                    {key === "adults"
                      ? "Ages 12+"
                      : "Ages 0\u201311"}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease ${plural}`}
                    disabled={value[key] <= min}
                    onClick={() => adjust(key, -1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">
                    {value[key]}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${plural}`}
                    disabled={value[key] >= (key === "adults" ? 9 : 8)}
                    onClick={() => adjust(key, 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus size={14} />
                  </button>
                </span>
                <span className="sr-only">{singular}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              triggerRef.current?.focus();
            }}
            className="mt-4 w-full rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
