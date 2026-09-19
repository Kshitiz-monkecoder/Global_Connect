"use client";

import { useMemo, useState, type ReactNode } from "react";
import { FlightCabinClass, FlightQuery } from "@/types/flights";
import { flightAirports, flightCabinClasses } from "@/data/flights";
import { formatDateLabel, toIsoDate } from "@/lib/flights/format";
import { cabinLabel, travellerSummary } from "@/lib/flights/query";
import Spinner from "@/components/ui/Spinner";
import { airportCity, airportCountry } from "@/lib/flights/airports";
import { getIcon } from "@/lib/icons";

const PlaneTakeoff = getIcon("PlaneTakeoff");
const PlaneLanding = getIcon("PlaneLanding");
const ArrowLeftRight = getIcon("ArrowLeftRight");
const Calendar = getIcon("Calendar");
const UserRound = getIcon("UserRound");
const Search = getIcon("Search");
const ChevronDown = getIcon("ChevronDown");
const Plus = getIcon("Plus");
const Minus = getIcon("Minus");

const airportIndex = new Map(flightAirports.map((a) => [a.code, a]));

function cityFor(code: string): string {
  if (!airportIndex.has(code)) return "Search any IATA code";
  const country = airportCountry(code);
  return country ? `${airportCity(code)}, ${country}` : airportCity(code);
}

function normalizeCode(value: string): string {
  return value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 3);
}

type StepperKey = "adults" | "children" | "infants";

const stepperRows: { key: StepperKey; label: string; hint: string; min: number; max: number }[] = [
  { key: "adults", label: "Adults", hint: "12 yrs+", min: 1, max: 9 },
  { key: "children", label: "Children", hint: "2-11 yrs", min: 0, max: 8 },
  { key: "infants", label: "Infants", hint: "Under 2 yrs", min: 0, max: 8 },
];

export default function FlightSearchBar({
  query,
  onSearch,
  busy = false,
}: {
  query: FlightQuery;
  onSearch: (next: FlightQuery) => void;
  busy?: boolean;
}) {
  const [draft, setDraft] = useState<FlightQuery>(query);
  const [lastQuery, setLastQuery] = useState<FlightQuery>(query);
  const [travellersOpen, setTravellersOpen] = useState(false);

  // Reset the editable draft whenever a new search result arrives
  // (React's documented "adjusting state when a prop changes" pattern).
  if (lastQuery !== query) {
    setLastQuery(query);
    setDraft(query);
  }

  const minDate = useMemo(() => toIsoDate(new Date()), []);
  const departure = formatDateLabel(draft.departureDate);
  const returning = draft.returnDate ? formatDateLabel(draft.returnDate) : null;

  const update = (patch: Partial<FlightQuery>) =>
    setDraft((current) => ({ ...current, ...patch }));

  const swap = () => {
    const next: FlightQuery = {
      ...draft,
      origin: draft.destination,
      destination: draft.origin,
    };
    setDraft(next);
    onSearch(next);
  };

  const step = (key: StepperKey, delta: number, min: number, max: number) =>
    update({
      [key]: Math.min(max, Math.max(min, draft[key] + delta)),
    } as Partial<FlightQuery>);

  return (
    <form
      id="flight-search"
      onSubmit={(event) => {
        event.preventDefault();
        setTravellersOpen(false);
        onSearch(draft);
      }}
      className="rounded-2xl border border-line bg-white p-3 shadow-sm sm:p-4"
    >
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-[1.2fr_auto_1.2fr_1fr_1fr_1.15fr_auto] lg:items-stretch lg:gap-0">
        <Field label="From" icon={<PlaneTakeoff size={15} />}>
          <input
            value={draft.origin}
            onChange={(e) => update({ origin: normalizeCode(e.target.value) })}
            list="flight-airport-codes"
            aria-label="Origin airport code"
            placeholder="DEL"
            className="w-full bg-transparent text-lg font-bold uppercase tracking-wide text-ink focus:outline-none"
          />
          <span className="mt-0.5 block truncate text-[11px] text-body">
            {cityFor(draft.origin)}
          </span>
        </Field>

        <div className="flex items-center justify-center lg:px-1">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-flights-blue transition-colors hover:bg-flights-blue-soft"
          >
            <ArrowLeftRight size={15} />
          </button>
        </div>

        <Field label="To" icon={<PlaneLanding size={15} />} divider>
          <input
            value={draft.destination}
            onChange={(e) =>
              update({ destination: normalizeCode(e.target.value) })
            }
            list="flight-airport-codes"
            aria-label="Destination airport code"
            placeholder="ATH"
            className="w-full bg-transparent text-lg font-bold uppercase tracking-wide text-ink focus:outline-none"
          />
          <span className="mt-0.5 block truncate text-[11px] text-body">
            {cityFor(draft.destination)}
          </span>
        </Field>

        <Field label="Departure" icon={<Calendar size={15} />} divider>
          <span className="text-lg font-bold text-ink">{departure.date}</span>
          <span className="mt-0.5 block text-[11px] text-body">
            {departure.weekday}
          </span>
          <DateOverlay
            value={draft.departureDate}
            min={minDate}
            label="Departure date"
            onChange={(value) => update({ departureDate: value })}
          />
        </Field>

        <Field label="Return" icon={<Calendar size={15} />} divider>
          <span className="text-lg font-bold text-ink">
            {returning ? returning.date : "One way"}
          </span>
          <span className="mt-0.5 block text-[11px] text-body">
            {returning ? returning.weekday : "Tap to add"}
          </span>
          <DateOverlay
            value={draft.returnDate ?? ""}
            min={draft.departureDate || minDate}
            label="Return date"
            onChange={(value) => update({ returnDate: value || undefined })}
          />
        </Field>

        <Field label="Travellers & Class" icon={<UserRound size={15} />} divider>
          <button
            type="button"
            onClick={() => setTravellersOpen((open) => !open)}
            aria-expanded={travellersOpen}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <span className="min-w-0">
              <span className="block text-lg font-bold text-ink">
                {travellerSummary(draft)}
              </span>
              <span className="mt-0.5 block text-[11px] text-body">
                {cabinLabel(draft)}
              </span>
            </span>
            <ChevronDown size={15} className="shrink-0 text-body" />
          </button>

          {travellersOpen && (
            <>
              <button
                type="button"
                aria-label="Close travellers"
                onClick={() => setTravellersOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />
              <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-line bg-white p-4 shadow-xl">
                <div className="flex flex-col gap-3">
                  {stepperRows.map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between gap-3"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-ink">
                          {row.label}
                        </span>
                        <span className="block text-[11px] text-body">
                          {row.hint}
                        </span>
                      </span>
                      <span className="flex items-center gap-2.5">
                        <StepperButton
                          label={`Decrease ${row.label}`}
                          disabled={draft[row.key] <= row.min}
                          onClick={() => step(row.key, -1, row.min, row.max)}
                        >
                          <Minus size={13} />
                        </StepperButton>
                        <span className="w-4 text-center text-sm font-bold text-ink">
                          {draft[row.key]}
                        </span>
                        <StepperButton
                          label={`Increase ${row.label}`}
                          disabled={draft[row.key] >= row.max}
                          onClick={() => step(row.key, 1, row.min, row.max)}
                        >
                          <Plus size={13} />
                        </StepperButton>
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  <span className="text-sm font-semibold text-ink">
                    Cabin Class
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {flightCabinClasses.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() =>
                          update({ travelClass: option.id as FlightCabinClass })
                        }
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          draft.travelClass === option.id
                            ? "border-flights-blue bg-flights-blue-soft text-flights-blue"
                            : "border-line text-body hover:bg-cream"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setTravellersOpen(false)}
                  className="mt-4 w-full rounded-xl bg-flights-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-flights-blue-dark"
                >
                  Done
                </button>
              </div>
            </>
          )}
        </Field>

        <div className="lg:pl-3">
          <button
            type="submit"
            disabled={busy}
            className="flex h-full w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-flights-blue to-flights-violet px-7 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-70"
          >
            {busy ? <Spinner size={16} /> : <Search size={16} />}
            {busy ? "Searching" : "Search Flights"}
          </button>
        </div>
      </div>

      <datalist id="flight-airport-codes">
        {flightAirports.map((airport) => (
          <option key={airport.code} value={airport.code}>
            {airport.city}, {airport.country} - {airport.airport}
          </option>
        ))}
      </datalist>
    </form>
  );
}

function Field({
  label,
  icon,
  children,
  divider = false,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
  divider?: boolean;
}) {
  return (
    <div
      className={`relative flex min-w-0 flex-col gap-1 rounded-xl px-3 py-2.5 lg:rounded-none ${
        divider ? "lg:border-l lg:border-line" : ""
      }`}
    >
      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-body">
        {icon}
        {label}
      </span>
      {children}
    </div>
  );
}

function DateOverlay({
  value,
  min,
  label,
  onChange,
}: {
  value: string;
  min: string;
  label: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="date"
      value={value}
      min={min}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
    />
  );
}

function StepperButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}
