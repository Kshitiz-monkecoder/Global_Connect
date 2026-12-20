"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocaleContext } from "@/components/i18n/LocaleProvider";
import { getIcon } from "@/lib/icons";
import { localizedPath } from "@/lib/i18n/config";
import type { ActivityCategoryId, ActivityItem } from "@/types/activities";

const Search = getIcon("Search");
const X = getIcon("X");
const ArrowRight = getIcon("ArrowRight");
const Clock = getIcon("Clock");
const MapPin = getIcon("MapPin");
const Star = getIcon("Star");

const CATEGORY_STYLES: Record<
  string,
  { pill: string; iconBg: string; glow: string }
> = {
  water: {
    pill: "bg-sky-50 text-sky-700 ring-sky-200",
    iconBg: "bg-sky-500 text-white",
    glow: "from-sky-900/70",
  },
  nature: {
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    iconBg: "bg-emerald-500 text-white",
    glow: "from-emerald-900/70",
  },
  culture: {
    pill: "bg-amber-50 text-amber-800 ring-amber-200",
    iconBg: "bg-amber-500 text-white",
    glow: "from-amber-900/70",
  },
  food: {
    pill: "bg-rose-50 text-rose-700 ring-rose-200",
    iconBg: "bg-rose-500 text-white",
    glow: "from-rose-900/70",
  },
  adventure: {
    pill: "bg-violet-50 text-violet-700 ring-violet-200",
    iconBg: "bg-violet-500 text-white",
    glow: "from-violet-900/70",
  },
  relax: {
    pill: "bg-teal-50 text-teal-700 ring-teal-200",
    iconBg: "bg-teal-500 text-white",
    glow: "from-teal-900/70",
  },
  other: {
    pill: "bg-brand-gold/15 text-brand-gold-dark ring-brand-gold/30",
    iconBg: "bg-brand-gold-dark text-white",
    glow: "from-brand-dark/80",
  },
};

const CATEGORY_IDS: ActivityCategoryId[] = [
  "water",
  "nature",
  "culture",
  "food",
  "adventure",
  "relax",
  "other",
];

export default function ActivitiesExplorer({
  activities,
}: {
  activities: ActivityItem[];
}) {
  const { locale, t } = useLocaleContext();
  const ta = t.activities;
  const [category, setCategory] = useState<"all" | ActivityCategoryId>("all");
  const [country, setCountry] = useState("all");
  const [query, setQuery] = useState("");

  const countries = useMemo(
    () => Array.from(new Set(activities.map((item) => item.trip.countryName))),
    [activities]
  );
  const availableCategories = useMemo(
    () =>
      CATEGORY_IDS.filter((id) =>
        activities.some((item) => item.category === id)
      ),
    [activities]
  );
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: activities.length };
    for (const item of activities) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [activities]);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      activities.filter((item) => {
        if (category !== "all" && item.category !== category) return false;
        if (country !== "all" && item.trip.countryName !== country) return false;
        if (!normalizedQuery) return true;
        return [
          item.title,
          item.description,
          item.trip.title,
          item.trip.route,
          item.trip.countryName,
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      }),
    [activities, category, country, normalizedQuery]
  );

  const hasFilters =
    category !== "all" || country !== "all" || query.trim().length > 0;
  const clearFilters = () => {
    setCategory("all");
    setCountry("all");
    setQuery("");
  };

  return (
    <div className="relative z-10 -mt-8 pb-20">
      <div className="rounded-3xl border border-line bg-white/95 p-4 shadow-xl shadow-brand-dark/10 backdrop-blur sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-line bg-cream px-4 py-3">
            <Search size={17} className="shrink-0 text-body" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={ta.searchPlaceholder}
              aria-label={ta.searchLabel}
              className="w-full min-w-0 bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label={ta.clearFilters}
                onClick={() => setQuery("")}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-body hover:bg-line/60"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCountry("all")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                country === "all"
                  ? "bg-brand-dark text-white"
                  : "bg-cream text-body hover:bg-brand-dark/5 hover:text-ink"
              }`}
            >
              {ta.allCountries}
            </button>
            {countries.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setCountry(name)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  country === name
                    ? "bg-brand-dark text-white"
                    : "bg-cream text-body hover:bg-brand-dark/5 hover:text-ink"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
              category === "all"
                ? "bg-brand-gold text-brand-dark shadow-sm"
                : "bg-cream text-body hover:bg-brand-gold/15 hover:text-ink"
            }`}
          >
            <Star size={13} />
            {ta.allCategories}
            <span className="opacity-70">{categoryCounts.all ?? 0}</span>
          </button>
          {availableCategories.map((id) => {
            const style = CATEGORY_STYLES[id] ?? CATEGORY_STYLES.other;
            const active = category === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold ring-1 transition-all ${
                  active
                    ? "bg-brand-dark text-white ring-brand-dark shadow-sm"
                    : `${style.pill} hover:-translate-y-0.5`
                }`}
              >
                {ta.categories[id as keyof typeof ta.categories] ?? id}
                <span className="opacity-70">{categoryCounts[id] ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink" role="status" aria-live="polite">
          {filtered.length === 1
            ? ta.resultCountSingular.replace("{count}", "1")
            : ta.resultCount.replace("{count}", String(filtered.length))}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-gold-dark hover:underline"
          >
            <X size={13} />
            {ta.clearFilters}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-line bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-cream text-brand-gold-dark">
            <Star size={24} />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink">
            {ta.emptyTitle}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-body">{ta.emptyBody}</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 rounded-full bg-brand-dark px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark-2"
          >
            {ta.clearFilters}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((activity, index) => {
            const style =
              CATEGORY_STYLES[activity.category] ?? CATEGORY_STYLES.other;
            const Icon = getIcon(activity.icon);
            return (
              <Link
                key={activity.id}
                href={localizedPath(locale, `/tours/${activity.trip.slug}`)}
                className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-brand-dark/15"
                style={{ animationDelay: `${Math.min(index, 9) * 40}ms` }}
              >
                <div className="relative h-52 w-full overflow-hidden">
                  <Image
                    src={activity.image}
                    alt={activity.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-t ${style.glow} via-black/10 to-transparent opacity-90`}
                  />
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 backdrop-blur ${style.pill}`}
                  >
                    <Icon size={12} />
                    {ta.categories[activity.category as keyof typeof ta.categories] ??
                      activity.category}
                  </span>
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                    <MapPin size={11} />
                    {activity.trip.countryName}
                  </span>
                  <span className="absolute bottom-3 left-3 flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
                    <Clock size={12} />
                    {ta.days
                      .replace("{days}", String(activity.trip.days))
                      .replace("{nights}", String(activity.trip.nights))}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${style.iconBg}`}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold leading-snug text-ink transition-colors group-hover:text-brand-gold-dark">
                        {activity.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-body/80">
                        {activity.trip.title}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-body">
                    {activity.description}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-body/70">
                        {ta.includedIn}
                      </p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-ink">
                        {activity.trip.route}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-dark px-3.5 py-2 text-xs font-bold text-white transition-colors group-hover:bg-brand-gold group-hover:text-brand-dark">
                      {ta.viewTrip}
                      <ArrowRight
                        size={13}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
