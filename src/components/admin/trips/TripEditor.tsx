"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import FormShell from "@/components/admin/kit/FormShell";
import GalleryUploader from "@/components/admin/kit/GalleryUploader";
import ImageUploader from "@/components/admin/kit/ImageUploader";
import PdfUploader from "@/components/admin/kit/PdfUploader";
import Repeater from "@/components/admin/kit/Repeater";
import Select from "@/components/admin/kit/Select";
import StatusChip from "@/components/admin/kit/StatusChip";
import TagInput from "@/components/admin/kit/TagInput";
import TextInput from "@/components/admin/kit/TextInput";
import Textarea from "@/components/admin/kit/Textarea";
import Toggle from "@/components/admin/kit/Toggle";
import DepartureManager from "@/components/admin/trips/DepartureManager";
import { useConfirm } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import type { ActionResult } from "@/lib/action";
import {
  convertPriceBlock,
  EXCLUSION_SUGGESTIONS,
  fromDateTimeLocalValue,
  HIGHLIGHT_ICONS,
  INCLUSION_SUGGESTIONS,
  roundTo,
  slugify,
  toDateTimeLocalValue,
  TRIP_BADGES,
  TRIP_MONTHS,
  TRIP_THEMES,
  type TripEditorInput,
} from "@/lib/admin/trips";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { evaluatePublishRules } from "@/lib/trips/publishRules";
import {
  archiveTrip,
  checkSlug,
  createTrip,
  deleteTrip,
  duplicateTrip,
  publishTrip,
  unpublishTrip,
  updateTrip,
} from "@/server/actions/trips";
import type {
  AdminCountryOption,
  AdminDepartureRow,
  AdminTripEditorData,
  AdminTripFaq,
  AdminTripHighlight,
  AdminTripItineraryDay,
  AdminTripPrice,
} from "@/types/admin-trips";

const Check = getIcon("Check");
const X = getIcon("X");
const Eye = getIcon("Eye");

type CurrencyCode = "INR" | "JPY";

interface PriceFormBlock {
  adult: string;
  child: string;
  original: string;
}

interface TripFormValues {
  title: string;
  slug: string;
  countryId: string;
  route: string;
  summary: string;
  about: string;
  badge: string;
  featured: boolean;
  themes: string[];
  bestMonths: string[];
  nights: string;
  days: string;
  prices: Record<CurrencyCode, PriceFormBlock>;
  heroImage: string | null;
  gallery: string[];
  brochureUrl: string | null;
  offerEndsAt: string;
  highlights: AdminTripHighlight[];
  itinerary: AdminTripItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  faqs: AdminTripFaq[];
}

function toFormValues(trip?: AdminTripEditorData): TripFormValues {
  if (!trip) {
    return {
      title: "",
      slug: "",
      countryId: "",
      route: "",
      summary: "",
      about: "",
      badge: "",
      featured: false,
      themes: [],
      bestMonths: [],
      nights: "1",
      days: "2",
      prices: {
        INR: { adult: "", child: "", original: "" },
        JPY: { adult: "", child: "", original: "" },
      },
      heroImage: null,
      gallery: [],
      brochureUrl: null,
      offerEndsAt: "",
      highlights: [],
      itinerary: [],
      inclusions: [],
      exclusions: [],
      faqs: [],
    };
  }

  return {
    title: trip.title,
    slug: trip.slug,
    countryId: trip.countryId,
    route: trip.route,
    summary: trip.summary,
    about: trip.about,
    badge: trip.badge,
    featured: trip.featured,
    themes: trip.themes,
    bestMonths: trip.bestMonths,
    nights: String(trip.nights),
    days: String(trip.days),
    prices: {
      INR: {
        adult: String(trip.prices.INR.adult || ""),
        child: String(trip.prices.INR.child || ""),
        original: trip.prices.INR.original ? String(trip.prices.INR.original) : "",
      },
      JPY: {
        adult: String(trip.prices.JPY.adult || ""),
        child: String(trip.prices.JPY.child || ""),
        original: trip.prices.JPY.original ? String(trip.prices.JPY.original) : "",
      },
    },
    heroImage: trip.heroImage || null,
    gallery: trip.gallery,
    brochureUrl: trip.brochureUrl,
    offerEndsAt: toDateTimeLocalValue(trip.offerEndsAt),
    highlights: trip.highlights,
    itinerary: trip.itinerary.map((day) => ({ ...day })),
    inclusions: trip.inclusions,
    exclusions: trip.exclusions,
    faqs: trip.faqs.map((faq) => ({ ...faq })),
  };
}

function numeric(value: string): number {
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function parsePriceBlock(block: PriceFormBlock): AdminTripPrice {
  return {
    adult: numeric(block.adult),
    child: numeric(block.child),
    original: block.original.trim() === "" ? null : numeric(block.original),
  };
}

const sectionClass = "scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const anchorLinkClass =
  "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900";
const actionButtonClass =
  "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

export interface TripEditorProps {
  mode: "create" | "edit";
  trip?: AdminTripEditorData;
  countries: AdminCountryOption[];
  fxJpyPerInr: number | null;
  departures: AdminDepartureRow[];
  today: string;
}

export default function TripEditor({
  mode,
  trip,
  countries,
  fxJpyPerInr,
  departures,
  today,
}: TripEditorProps) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();

  const [values, setValues] = useState<TripFormValues>(() => toFormValues(trip));
  const [baseline, setBaseline] = useState<TripFormValues>(() =>
    toFormValues(trip)
  );
  const [updatedAt, setUpdatedAt] = useState<string>(trip?.updatedAt ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [slugStatus, setSlugStatus] = useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const [childTouched, setChildTouched] = useState<Record<CurrencyCode, boolean>>(
    () =>
      mode === "edit"
        ? { INR: true, JPY: true }
        : { INR: false, JPY: false }
  );
  const [actionBusy, setActionBusy] = useState(false);

  const hasChanges = JSON.stringify(values) !== JSON.stringify(baseline);
  const status = trip?.status ?? "DRAFT";
  const bookingsCount = trip?.bookingsCount ?? 0;
  const openDepartures = trip?.openDepartures ?? 0;

  const clearError = (key: string) => {
    setFieldErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const clearPrefix = (prefix: string) => {
    setFieldErrors((previous) => {
      const next: Record<string, string> = {};
      let changed = false;
      for (const [key, value] of Object.entries(previous)) {
        if (key.startsWith(prefix)) changed = true;
        else next[key] = value;
      }
      return changed ? next : previous;
    });
  };

  const update = <K extends keyof TripFormValues>(
    key: K,
    value: TripFormValues[K]
  ) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    clearError(String(key));
  };

  const updateTitle = (title: string) => {
    setValues((previous) => ({
      ...previous,
      title,
      slug: slugTouched ? previous.slug : slugify(title),
    }));
    clearError("title");
    if (!slugTouched) clearError("slug");
  };

  const updateSlug = (slug: string) => {
    setSlugTouched(true);
    setSlugStatus("idle");
    update("slug", slug);
  };

  const handleSlugBlur = async () => {
    const slug = values.slug.trim();
    if (!slug) return;
    setSlugStatus("checking");
    const result = await checkSlug({
      slug,
      excludeId: trip?.id,
    });
    if (!result.ok) {
      setSlugStatus("idle");
      return;
    }
    if (result.data.available) {
      setSlugStatus("available");
      clearError("slug");
    } else {
      setSlugStatus("taken");
      setFieldErrors((previous) => ({
        ...previous,
        slug: messages.trips.slugTaken(),
      }));
    }
  };

  const updatePrice = (
    currency: CurrencyCode,
    field: keyof PriceFormBlock,
    value: string
  ) => {
    if (field === "child") {
      setChildTouched((previous) => ({ ...previous, [currency]: true }));
    }
    setValues((previous) => {
      const block = { ...previous.prices[currency], [field]: value };
      if (field === "adult" && !childTouched[currency]) {
        const adult = Number(value);
        block.child =
          value.trim() !== "" && Number.isFinite(adult) && adult > 0
            ? String(roundTo(adult * 0.75, currency === "JPY" ? 100 : 10))
            : "";
      }
      return {
        ...previous,
        prices: { ...previous.prices, [currency]: block },
      };
    });
    clearError(`prices.${currency}.${field}`);
    if (field === "adult") clearError(`prices.${currency}.original`);
  };

  const handleConvert = (from: CurrencyCode, to: CurrencyCode) => {
    if (!fxJpyPerInr) return;
    const converted = convertPriceBlock(
      parsePriceBlock(values.prices[from]),
      from,
      to,
      fxJpyPerInr
    );
    setValues((previous) => ({
      ...previous,
      prices: {
        ...previous.prices,
        [to]: {
          adult: converted.adult > 0 ? String(converted.adult) : "",
          child: converted.child > 0 ? String(converted.child) : "",
          original:
            converted.original !== null && converted.original > 0
              ? String(converted.original)
              : "",
        },
      },
    }));
    clearPrefix(`prices.${to}.`);
  };

  const toggleMonth = (month: (typeof TRIP_MONTHS)[number]) => {
    setValues((previous) => {
      const exists = previous.bestMonths.includes(month);
      const bestMonths = exists
        ? previous.bestMonths.filter((item) => item !== month)
        : [...previous.bestMonths, month].sort(
            (a, b) =>
              TRIP_MONTHS.indexOf(a as (typeof TRIP_MONTHS)[number]) -
              TRIP_MONTHS.indexOf(b as (typeof TRIP_MONTHS)[number])
          );
      return { ...previous, bestMonths };
    });
    clearError("bestMonths");
  };

  const handleNightsChange = (value: string) => {
    setValues((previous) => {
      const parsed = Number(value);
      const nextDays =
        value.trim() !== "" && Number.isFinite(parsed)
          ? String(Math.max(0, parsed + 1))
          : previous.days;
      return { ...previous, nights: value, days: nextDays };
    });
    clearError("nights");
    clearError("days");
  };

  const buildPayload = (): TripEditorInput => ({
    title: values.title,
    slug: values.slug,
    countryId: values.countryId,
    route: values.route,
    summary: values.summary,
    about: values.about,
    badge: values.badge as TripEditorInput["badge"],
    featured: values.featured,
    themes: values.themes,
    bestMonths: values.bestMonths as TripEditorInput["bestMonths"],
    nights: values.nights as unknown as number,
    days: values.days as unknown as number,
    prices: values.prices as unknown as TripEditorInput["prices"],
    heroImage: values.heroImage ?? "",
    gallery: values.gallery,
    brochureUrl: values.brochureUrl,
    offerEndsAt: fromDateTimeLocalValue(values.offerEndsAt),
    highlights: values.highlights,
    itinerary: values.itinerary,
    inclusions: values.inclusions,
    exclusions: values.exclusions,
    faqs: values.faqs,
  });

  const handleSubmit = async () => {
    setFieldErrors({});
    const payload = buildPayload();

    if (mode === "create") {
      const result = await createTrip(payload);
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        throw new Error(result.error);
      }
      setBaseline(values);
      toast.success(messages.trips.created());
      router.push(`/admin/trips/${result.data.id}`);
      return;
    }

    if (!trip) return;
    const result = await updateTrip({
      ...payload,
      id: trip.id,
      updatedAt: updatedAt || trip.updatedAt,
    });
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      toast.error(result.error);
      throw new Error(result.error);
    }
    setBaseline(values);
    setUpdatedAt(result.data.updatedAt);
    toast.success(messages.trips.saved());
    router.refresh();
  };

  const handleDiscard = () => {
    setValues(baseline);
    setFieldErrors({});
    setSlugStatus("idle");
  };

  const runAction = async <T,>(
    action: () => Promise<ActionResult<T>>,
    successMessage: (data: T) => string,
    onSuccess?: (data: T) => void
  ) => {
    if (actionBusy) return;
    setActionBusy(true);
    const handle = toast.loading(messages.trips.loading());
    try {
      const result = await action();
      if (result.ok) {
        handle.update(successMessage(result.data), { kind: "success" });
        onSuccess?.(result.data);
        router.refresh();
      } else {
        handle.update(result.error, { kind: "error" });
      }
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setActionBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!trip) return;
    await runAction(
      () => publishTrip(trip.id),
      () => messages.trips.published(),
      (data) => setUpdatedAt(data.updatedAt)
    );
  };

  const handleUnpublish = async () => {
    if (!trip) return;
    const confirmed = await confirm({
      title:
        status === "ARCHIVED"
          ? `Restore ${trip.title} to drafts?`
          : `Move ${trip.title} to drafts?`,
      description:
        status === "ARCHIVED"
          ? "The trip becomes a draft and can be edited and published again."
          : "The trip will be hidden from the public site until it is published again.",
      confirmLabel: status === "ARCHIVED" ? "Restore to drafts" : "Move to drafts",
    });
    if (!confirmed) return;
    await runAction(
      () => unpublishTrip(trip.id),
      () => messages.trips.movedToDrafts(),
      (data) => setUpdatedAt(data.updatedAt)
    );
  };

  const handleArchive = async () => {
    if (!trip) return;
    const confirmed = await confirm({
      title: `Archive ${trip.title}?`,
      description:
        "This hides the trip from the public site. Existing bookings are kept.",
      confirmLabel: "Archive trip",
      tone: "danger",
    });
    if (!confirmed) return;
    await runAction(
      () => archiveTrip(trip.id),
      () => messages.trips.archived(),
      (data) => setUpdatedAt(data.updatedAt)
    );
  };

  const handleDuplicate = async () => {
    if (!trip) return;
    await runAction(
      () => duplicateTrip(trip.id),
      () => messages.trips.duplicated(),
      (data) => router.push(`/admin/trips/${data.id}`)
    );
  };

  const handleDelete = async () => {
    if (!trip) return;
    const confirmed = await confirm({
      title: `Delete ${trip.title}?`,
      description: "This permanently deletes the trip. This cannot be undone.",
      confirmLabel: "Delete trip",
      tone: "danger",
    });
    if (!confirmed) return;
    await runAction(
      () => deleteTrip(trip.id),
      () => messages.trips.deleted(),
      () => router.push("/admin/trips")
    );
  };

  const nightsNumber = numeric(values.nights);
  const daysNumber = numeric(values.days);
  const routeCities = values.route
    .split("•")
    .map((city) => city.trim())
    .filter(Boolean);

  const checklist = evaluatePublishRules({
    title: values.title,
    slug: values.slug,
    countryId: values.countryId,
    summary: values.summary,
    about: values.about,
    heroImage: values.heroImage ?? "",
    nights: nightsNumber,
    itinerary: values.itinerary,
    inclusions: values.inclusions,
    prices: [
      { currency: "INR", adult: numeric(values.prices.INR.adult) },
      { currency: "JPY", adult: numeric(values.prices.JPY.adult) },
    ],
    openDepartures,
  });
  const blockersOk = checklist.blockers.every((rule) => rule.passed);

  const publishDisabledReason =
    mode === "create"
      ? "Save the trip first to publish it."
      : status === "PUBLISHED"
        ? null
        : status === "ARCHIVED"
          ? messages.trips.archivedPublish()
          : hasChanges
            ? "Save your changes before publishing."
            : !blockersOk
              ? "Complete all checklist items to publish."
              : null;

  const renderDiscount = (currency: CurrencyCode) => {
    const block = values.prices[currency];
    const adult = numeric(block.adult);
    const original = block.original.trim() === "" ? 0 : numeric(block.original);
    if (original > 0 && adult > 0 && original >= adult) {
      const percent = Math.round((1 - adult / original) * 100);
      return (
        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
          {percent}% OFF
        </span>
      );
    }
    if (original > 0 && adult > 0 && original < adult) {
      return (
        <span className="text-[11px] font-semibold text-red-600">
          Original price must be at least the sale price
        </span>
      );
    }
    return null;
  };

  const navItems = [
    { id: "trip-basics", label: "Basics" },
    { id: "trip-pricing", label: "Pricing & duration" },
    { id: "trip-media", label: "Media" },
    { id: "trip-highlights", label: "Highlights" },
    { id: "trip-itinerary", label: "Itinerary" },
    { id: "trip-inclusions", label: "Inclusions & exclusions" },
    { id: "trip-faqs", label: "FAQs" },
    { id: "trip-publishing", label: "Publishing" },
    { id: "trip-departures", label: "Departures" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <nav
        aria-label="Trip editor sections"
        className="sticky top-[3.8rem] z-20 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-sm backdrop-blur"
      >
        {navItems.map((item) => (
          <a key={item.id} href={`#${item.id}`} className={anchorLinkClass}>
            {item.label}
          </a>
        ))}
      </nav>

      <FormShell
        onSubmit={handleSubmit}
        onDiscard={handleDiscard}
        hasChanges={hasChanges}
        submitLabel={mode === "create" ? "Create trip" : "Save trip"}
      >
        <div className="flex flex-col gap-5">
          {/* Basics */}
          <section id="trip-basics" className={sectionClass}>
            <h2 className="font-sans text-base font-bold text-slate-900">
              Basics
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Field label="Title" required error={fieldErrors.title}>
                <TextInput
                  value={values.title}
                  onChange={(event) => updateTitle(event.target.value)}
                  maxLength={160}
                  invalid={Boolean(fieldErrors.title)}
                />
              </Field>

              <Field
                label="Slug"
                required
                error={
                  fieldErrors.slug ??
                  (slugStatus === "taken" ? messages.trips.slugTaken() : undefined)
                }
                hint={
                  slugStatus === "available"
                    ? messages.trips.slugAvailable()
                    : slugStatus === "checking"
                      ? "Checking availability…"
                      : `Public URL: /tours/${values.slug || "your-trip"}`
                }
              >
                <TextInput
                  value={values.slug}
                  onChange={(event) => updateSlug(event.target.value)}
                  onBlur={() => void handleSlugBlur()}
                  maxLength={120}
                  invalid={
                    Boolean(fieldErrors.slug) || slugStatus === "taken"
                  }
                />
              </Field>

              <Field label="Country" required error={fieldErrors.countryId}>
                <Select
                  value={values.countryId}
                  onChange={(event) => update("countryId", event.target.value)}
                  invalid={Boolean(fieldErrors.countryId)}
                >
                  <option value="">Select a country</option>
                  {countries.map((country) => (
                    <option key={country.id} value={country.id}>
                      {country.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Route / cities"
                hint="Press Enter or comma after each city; shown as “ · ” separated."
                error={fieldErrors.route}
              >
                <TagInput
                  value={routeCities}
                  onChange={(tags) => update("route", tags.join(" • "))}
                  placeholder="Add a city"
                  max={15}
                />
              </Field>

              <Field
                label="Summary"
                error={fieldErrors.summary}
                hint={`${values.summary.length}/160 characters`}
                className="lg:col-span-2"
              >
                <TextInput
                  value={values.summary}
                  onChange={(event) => update("summary", event.target.value)}
                  maxLength={160}
                  invalid={Boolean(fieldErrors.summary)}
                />
              </Field>

              <Field
                label="About"
                error={fieldErrors.about}
                className="lg:col-span-2"
              >
                <Textarea
                  rows={6}
                  value={values.about}
                  onChange={(event) => update("about", event.target.value)}
                  maxLength={8000}
                  invalid={Boolean(fieldErrors.about)}
                />
              </Field>

              <Field label="Badge" error={fieldErrors.badge}>
                <Select
                  value={values.badge}
                  onChange={(event) => update("badge", event.target.value)}
                >
                  <option value="">None</option>
                  {TRIP_BADGES.map((badge) => (
                    <option key={badge} value={badge}>
                      {badge}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="flex flex-col justify-end">
                <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                  <Toggle
                    checked={values.featured}
                    onChange={(checked) => update("featured", checked)}
                    label="Featured trip"
                    description="Show in featured trip sections on the home page."
                  />
                </div>
              </div>

              <Field
                label="Themes"
                hint="Pick from the list or add a custom theme."
                error={fieldErrors.themes}
                className="lg:col-span-2"
              >
                <TagInput
                  value={values.themes}
                  onChange={(themes) => update("themes", themes)}
                  suggestions={[...TRIP_THEMES]}
                  placeholder="Add a theme"
                  max={20}
                />
              </Field>

              <Field
                label="Best months"
                hint="Months when this trip is recommended."
                error={fieldErrors.bestMonths}
                className="lg:col-span-2"
              >
                <div className="flex flex-wrap gap-2">
                  {TRIP_MONTHS.map((month) => {
                    const active = values.bestMonths.includes(month);
                    return (
                      <button
                        key={month}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleMonth(month)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-brand-dark/20 bg-brand-dark/10 text-brand-dark"
                            : "border-slate-200 text-slate-600 hover:border-brand-dark/20 hover:text-brand-dark"
                        }`}
                      >
                        {month}
                      </button>
                    );
                  })}
                </div>
              </Field>
            </div>
          </section>

          {/* Pricing & duration */}
          <section id="trip-pricing" className={sectionClass}>
            <h2 className="font-sans text-base font-bold text-slate-900">
              Pricing &amp; duration
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-5 sm:max-w-md">
              <Field
                label="Nights"
                required
                error={fieldErrors.nights}
                hint="Days auto-fill as nights + 1."
              >
                <TextInput
                  type="number"
                  min={0}
                  max={365}
                  value={values.nights}
                  onChange={(event) => handleNightsChange(event.target.value)}
                  invalid={Boolean(fieldErrors.nights)}
                />
              </Field>
              <Field label="Days" required error={fieldErrors.days}>
                <TextInput
                  type="number"
                  min={0}
                  max={366}
                  value={values.days}
                  onChange={(event) => update("days", event.target.value)}
                  invalid={Boolean(fieldErrors.days)}
                />
              </Field>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
              {(["INR", "JPY"] as const).map((currency) => {
                const symbol = currency === "INR" ? "₹" : "¥";
                const label = currency === "INR" ? "INR" : "JPY";
                const block = values.prices[currency];
                return (
                  <div
                    key={currency}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-800">
                        {symbol} {label}
                      </h3>
                      {renderDiscount(currency)}
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Field
                        label="Adult price"
                        error={fieldErrors[`prices.${currency}.adult`]}
                      >
                        <TextInput
                          type="number"
                          min={0}
                          value={block.adult}
                          onChange={(event) =>
                            updatePrice(currency, "adult", event.target.value)
                          }
                          invalid={Boolean(
                            fieldErrors[`prices.${currency}.adult`]
                          )}
                        />
                      </Field>
                      <Field
                        label="Child price"
                        error={fieldErrors[`prices.${currency}.child`]}
                      >
                        <TextInput
                          type="number"
                          min={0}
                          value={block.child}
                          onChange={(event) =>
                            updatePrice(currency, "child", event.target.value)
                          }
                          invalid={Boolean(
                            fieldErrors[`prices.${currency}.child`]
                          )}
                        />
                      </Field>
                      <Field
                        label="Original price"
                        error={fieldErrors[`prices.${currency}.original`]}
                      >
                        <TextInput
                          type="number"
                          min={0}
                          value={block.original}
                          onChange={(event) =>
                            updatePrice(currency, "original", event.target.value)
                          }
                          invalid={Boolean(
                            fieldErrors[`prices.${currency}.original`]
                          )}
                        />
                      </Field>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!fxJpyPerInr}
                onClick={() => handleConvert("INR", "JPY")}
                className={actionButtonClass}
              >
                Fill ¥ from ₹ using the exchange rate
              </button>
              <button
                type="button"
                disabled={!fxJpyPerInr}
                onClick={() => handleConvert("JPY", "INR")}
                className={actionButtonClass}
              >
                Fill ₹ from ¥ using the exchange rate
              </button>
              {!fxJpyPerInr && (
                <span className="text-xs text-slate-500">
                  Set the exchange rate in Site content to use auto-fill.
                </span>
              )}
            </div>

            <div className="mt-4 sm:max-w-sm">
              <Field
                label="Offer ends at"
                hint="Optional. The countdown shows while this is in the future."
                error={fieldErrors.offerEndsAt}
              >
                <TextInput
                  type="datetime-local"
                  value={values.offerEndsAt}
                  onChange={(event) =>
                    update("offerEndsAt", event.target.value)
                  }
                />
              </Field>
            </div>
          </section>

          {/* Media */}
          <section id="trip-media" className={sectionClass}>
            <h2 className="font-sans text-base font-bold text-slate-900">
              Media
            </h2>
            <div className="mt-4 flex flex-col gap-5">
              <ImageUploader
                label="Hero image"
                hint="Required to publish. JPG, PNG or WebP up to 5 MB."
                folder="trips"
                value={values.heroImage}
                onChange={(url) => update("heroImage", url)}
                error={fieldErrors.heroImage}
              />
              <GalleryUploader
                label="Gallery"
                hint="Optional. Up to 12 JPG, PNG or WebP images; reorder with the arrows."
                folder="trips"
                max={12}
                value={values.gallery}
                onChange={(gallery) => update("gallery", gallery)}
                error={fieldErrors.gallery}
              />
              <PdfUploader
                label="Brochure PDF"
                hint="Optional PDF up to 10 MB. Shown as Download Brochure on the trip page."
                value={values.brochureUrl}
                onChange={(url) => update("brochureUrl", url)}
                error={fieldErrors.brochureUrl}
              />
            </div>
          </section>

          {/* Highlights */}
          <section id="trip-highlights" className={sectionClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-sans text-base font-bold text-slate-900">
                Highlights
              </h2>
              {fieldErrors.highlights && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {fieldErrors.highlights}
                </p>
              )}
            </div>
            <div className="mt-4">
              <Repeater
                items={values.highlights}
                onChange={(highlights) => update("highlights", highlights)}
                createItem={() => ({ icon: "Star", label: "" })}
                addLabel="Add highlight"
                emptyLabel="No highlights yet."
                renderItem={(item, helpers) => {
                  const Icon = getIcon(item.icon);
                  return (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[13rem_1fr]">
                      <Field
                        label="Icon"
                        error={fieldErrors[`highlights.${helpers.index}.icon`]}
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-brand-dark">
                            <Icon size={18} />
                          </span>
                          <Select
                            value={item.icon}
                            onChange={(event) =>
                              helpers.update({
                                ...item,
                                icon: event.target.value,
                              })
                            }
                          >
                            {HIGHLIGHT_ICONS.map((iconName) => (
                              <option key={iconName} value={iconName}>
                                {iconName}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </Field>
                      <Field
                        label="Highlight"
                        error={fieldErrors[`highlights.${helpers.index}.label`]}
                      >
                        <TextInput
                          value={item.label}
                          onChange={(event) =>
                            helpers.update({
                              ...item,
                              label: event.target.value,
                            })
                          }
                          maxLength={160}
                          placeholder="e.g. Overnight houseboat in Alleppey"
                        />
                      </Field>
                    </div>
                  );
                }}
              />
            </div>
          </section>

          {/* Itinerary */}
          <section id="trip-itinerary" className={sectionClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-sans text-base font-bold text-slate-900">
                Itinerary
              </h2>
              <button
                type="button"
                disabled={daysNumber < 1}
                onClick={() => {
                  const count = Math.max(1, Math.min(Math.round(daysNumber), 60));
                  setValues((previous) => {
                    const existing = previous.itinerary;
                    const next = Array.from({ length: count }, (_, index) =>
                      existing[index]
                        ? existing[index]
                        : {
                            day: index + 1,
                            title: `Day ${index + 1}`,
                            description: "",
                            overnight: "",
                            image: "",
                          }
                    );
                    return {
                      ...previous,
                      itinerary: next.map((day, index) => ({
                        ...day,
                        day: index + 1,
                      })),
                    };
                  });
                  clearError("itinerary");
                }}
                className={actionButtonClass}
              >
                Create {Math.max(0, Math.round(daysNumber))} day cards from
                duration
              </button>
            </div>
            {fieldErrors.itinerary && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                {fieldErrors.itinerary}
              </p>
            )}
            <div className="mt-4">
              <Repeater
                items={values.itinerary}
                onChange={(itinerary) =>
                  update(
                    "itinerary",
                    itinerary.map((day, index) => ({ ...day, day: index + 1 }))
                  )
                }
                createItem={() => ({
                  day: values.itinerary.length + 1,
                  title: "",
                  description: "",
                  overnight: "",
                  image: "",
                })}
                addLabel="Add day"
                emptyLabel="No itinerary days yet. Add days or create them from the duration."
                renderItem={(item, helpers) => (
                  <div className="flex flex-col gap-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[7rem_1fr]">
                      <Field label="Day" error={fieldErrors[`itinerary.${helpers.index}.day`]}>
                        <TextInput
                          type="number"
                          min={1}
                          value={String(item.day)}
                          onChange={(event) =>
                            helpers.update({
                              ...item,
                              day: Math.max(1, numeric(event.target.value)),
                            })
                          }
                        />
                      </Field>
                      <Field
                        label="Title"
                        error={fieldErrors[`itinerary.${helpers.index}.title`]}
                      >
                        <TextInput
                          value={item.title}
                          onChange={(event) =>
                            helpers.update({ ...item, title: event.target.value })
                          }
                          maxLength={160}
                          placeholder="Day title"
                        />
                      </Field>
                    </div>
                    <Field
                      label="Description"
                      error={fieldErrors[`itinerary.${helpers.index}.description`]}
                    >
                      <Textarea
                        rows={3}
                        value={item.description}
                        onChange={(event) =>
                          helpers.update({
                            ...item,
                            description: event.target.value,
                          })
                        }
                        maxLength={4000}
                      />
                    </Field>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr]">
                      <Field
                        label="Overnight city"
                        error={fieldErrors[`itinerary.${helpers.index}.overnight`]}
                      >
                        <TextInput
                          value={item.overnight}
                          onChange={(event) =>
                            helpers.update({
                              ...item,
                              overnight: event.target.value,
                            })
                          }
                          maxLength={120}
                          placeholder="Optional"
                        />
                      </Field>
                      <ImageUploader
                        label="Day image (optional)"
                        hint="Optional image for this day."
                        folder="trips"
                        value={item.image || null}
                        onChange={(url) =>
                          helpers.update({ ...item, image: url ?? "" })
                        }
                        error={fieldErrors[`itinerary.${helpers.index}.image`]}
                      />
                    </div>
                  </div>
                )}
              />
            </div>
          </section>

          {/* Inclusions & exclusions */}
          <section id="trip-inclusions" className={sectionClass}>
            <h2 className="font-sans text-base font-bold text-slate-900">
              Inclusions &amp; exclusions
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Field
                label="Inclusions"
                hint="Press Enter or comma to add. Click a suggestion to include it."
                error={fieldErrors.inclusions}
              >
                <TagInput
                  value={values.inclusions}
                  onChange={(inclusions) => update("inclusions", inclusions)}
                  suggestions={INCLUSION_SUGGESTIONS}
                  placeholder="Add an inclusion"
                  max={50}
                />
              </Field>
              <Field
                label="Exclusions"
                hint="Press Enter or comma to add."
                error={fieldErrors.exclusions}
              >
                <TagInput
                  value={values.exclusions}
                  onChange={(exclusions) => update("exclusions", exclusions)}
                  suggestions={EXCLUSION_SUGGESTIONS}
                  placeholder="Add an exclusion"
                  max={50}
                />
              </Field>
            </div>
          </section>

          {/* FAQs */}
          <section id="trip-faqs" className={sectionClass}>
            <h2 className="font-sans text-base font-bold text-slate-900">
              FAQs
            </h2>
            {fieldErrors.faqs && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                {fieldErrors.faqs}
              </p>
            )}
            <div className="mt-4">
              <Repeater
                items={values.faqs}
                onChange={(faqs) => update("faqs", faqs)}
                createItem={() => ({ question: "", answer: "" })}
                addLabel="Add FAQ"
                emptyLabel="No FAQs yet."
                renderItem={(item, helpers) => (
                  <div className="flex flex-col gap-4">
                    <Field
                      label="Question"
                      error={fieldErrors[`faqs.${helpers.index}.question`]}
                    >
                      <TextInput
                        value={item.question}
                        onChange={(event) =>
                          helpers.update({
                            ...item,
                            question: event.target.value,
                          })
                        }
                        maxLength={300}
                      />
                    </Field>
                    <Field
                      label="Answer"
                      error={fieldErrors[`faqs.${helpers.index}.answer`]}
                    >
                      <Textarea
                        rows={3}
                        value={item.answer}
                        onChange={(event) =>
                          helpers.update({ ...item, answer: event.target.value })
                        }
                        maxLength={3000}
                      />
                    </Field>
                  </div>
                )}
              />
            </div>
          </section>

          {/* Publishing */}
          <section id="trip-publishing" className={sectionClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-sans text-base font-bold text-slate-900">
                Publishing
              </h2>
              <StatusChip status={status} />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Publish checklist
                </h3>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {checklist.blockers.map((rule) => (
                    <li
                      key={rule.key}
                      className={`flex items-center gap-2 text-sm ${
                        rule.passed ? "text-slate-600" : "text-red-600"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          rule.passed
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {rule.passed ? <Check size={13} /> : <X size={13} />}
                      </span>
                      {rule.label}
                    </li>
                  ))}
                  {checklist.warnings.map((rule) => (
                    <li
                      key={rule.key}
                      className={`flex items-center gap-2 text-sm ${
                        rule.passed ? "text-slate-600" : "text-amber-700"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          rule.passed
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {rule.passed ? <Check size={13} /> : <X size={13} />}
                      </span>
                      {rule.label}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {mode === "edit" && trip ? (
                    <Link
                      href={`/tours/${values.slug || trip.slug}?preview=1`}
                      target="_blank"
                      rel="noreferrer"
                      className={actionButtonClass}
                    >
                      <Eye size={15} />
                      Preview
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="Save the trip first"
                      className={actionButtonClass}
                    >
                      <Eye size={15} />
                      Preview
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={
                      mode === "create" ||
                      actionBusy ||
                      status === "PUBLISHED" ||
                      status === "ARCHIVED" ||
                      hasChanges ||
                      !blockersOk
                    }
                    onClick={() => void handlePublish()}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-dark px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {status === "PUBLISHED" ? "Published" : "Publish"}
                  </button>

                  {mode === "edit" && trip && status === "PUBLISHED" && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleUnpublish()}
                      className={actionButtonClass}
                    >
                      Unpublish
                    </button>
                  )}

                  {mode === "edit" && trip && status === "ARCHIVED" && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleUnpublish()}
                      className={actionButtonClass}
                    >
                      Restore to drafts
                    </button>
                  )}

                  {mode === "edit" && trip && status !== "ARCHIVED" && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleArchive()}
                      className={actionButtonClass}
                    >
                      Archive
                    </button>
                  )}

                  {mode === "edit" && trip && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleDuplicate()}
                      className={actionButtonClass}
                    >
                      Duplicate
                    </button>
                  )}

                  {mode === "edit" && trip && bookingsCount === 0 && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleDelete()}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Delete
                    </button>
                  )}
                </div>

                {publishDisabledReason && (
                  <p className="text-xs text-slate-500">{publishDisabledReason}</p>
                )}
                {mode === "edit" && trip && bookingsCount > 0 && (
                  <p className="text-xs text-slate-500">
                    {messages.trips.deleteBlocked()}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Departures */}
          <section id="trip-departures" className={sectionClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-sans text-base font-bold text-slate-900">
                Departures
              </h2>
              {mode === "edit" && trip && (
                <span className="text-xs text-slate-500">
                  {openDepartures} open{" "}
                  {openDepartures === 1 ? "departure" : "departures"}
                </span>
              )}
            </div>
            {mode === "edit" && trip ? (
              <div className="mt-4">
                <DepartureManager
                  tripId={trip.id}
                  departures={departures}
                  today={today}
                />
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Save the trip first
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create the trip, then add departure dates and seats from this
                  tab.
                </p>
              </div>
            )}
          </section>
        </div>
      </FormShell>
    </div>
  );
}
