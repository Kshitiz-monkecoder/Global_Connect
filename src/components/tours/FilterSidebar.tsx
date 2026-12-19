"use client";

import { CURRENCIES, type Currency } from "@/config/currency";
import {
  DURATION_BANDS,
  MONTHS,
  RATING_OPTIONS,
} from "@/lib/trips/filters";
import type { TripSearch } from "@/lib/trips/searchParams";
import type { CountryOption } from "@/components/travel/TravelFields";
import { getIcon } from "@/lib/icons";

const ChevronDown = getIcon("ChevronDown");

function SelectField({
  id,
  label,
  value,
  onChange,
  children,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="py-4">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <span className="relative mt-3 block">
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none rounded-xl border border-line bg-white py-2.5 pl-3 pr-9 text-sm text-ink focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          {children}
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-body"
        />
      </span>
    </div>
  );
}

export default function FilterSidebar({
  state,
  currency,
  themes,
  countries,
  hasReviews,
  onChange,
  onClear,
  pending = false,
}: {
  state: TripSearch;
  currency: Currency;
  themes: string[];
  countries?: CountryOption[];
  hasReviews: boolean;
  onChange: (patch: Partial<TripSearch>) => void;
  onClear: () => void;
  pending?: boolean;
}) {
  const budgetBands = CURRENCIES[currency].budgetBands;

  return (
    <aside className="min-w-0">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="font-display text-lg font-bold text-ink">
          Filter Packages
        </h2>

        <div className="mt-3 flex flex-col divide-y divide-line">
          {countries && countries.length > 0 && (
            <SelectField
              id="filter-country"
              label="Country"
              value={state.country ?? ""}
              onChange={(value) =>
                onChange({ country: value ? (value as "india" | "japan") : undefined })
              }
              disabled={pending}
            >
              <option value="">All countries</option>
              {countries.map((country) => (
                <option key={country.slug} value={country.slug}>
                  {country.name}
                </option>
              ))}
            </SelectField>
          )}

          <SelectField
            id="filter-budget"
            label="Budget Per Person"
            value={state.budget ?? ""}
            onChange={(value) => onChange({ budget: value || undefined })}
            disabled={pending}
          >
            <option value="">Any budget</option>
            {budgetBands.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </SelectField>

          <SelectField
            id="filter-duration"
            label="Trip Duration"
            value={state.duration ?? ""}
            onChange={(value) =>
              onChange({
                duration: value
                  ? (value as (typeof DURATION_BANDS)[number]["id"])
                  : undefined,
              })
            }
            disabled={pending}
          >
            <option value="">Any duration</option>
            {DURATION_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </SelectField>

          <SelectField
            id="filter-theme"
            label="Theme"
            value={state.theme ?? ""}
            onChange={(value) => onChange({ theme: value || undefined })}
            disabled={pending}
          >
            <option value="">All themes</option>
            {themes.map((theme) => (
              <option key={theme} value={theme}>
                {theme}
              </option>
            ))}
          </SelectField>

          <SelectField
            id="filter-month"
            label="Travel Month"
            value={state.month ?? ""}
            onChange={(value) =>
              onChange({
                month: value
                  ? (value as (typeof MONTHS)[number])
                  : undefined,
              })
            }
            disabled={pending}
          >
            <option value="">Any month</option>
            {MONTHS.map((month) => (
              <option key={month} value={month}>
                {month}
              </option>
            ))}
          </SelectField>

          {hasReviews && (
            <SelectField
              id="filter-rating"
              label="Rating"
              value={state.rating ? String(state.rating) : ""}
              onChange={(value) =>
                onChange({ rating: value ? Number(value) : undefined })
              }
              disabled={pending}
            >
              {RATING_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          )}
        </div>

        <button
          type="button"
          onClick={onClear}
          className="mt-2 w-full rounded-xl border border-tours-purple/40 px-4 py-2.5 text-sm font-semibold text-tours-purple transition-colors hover:bg-tours-purple-soft"
        >
          Clear All Filters
        </button>
      </div>
    </aside>
  );
}
