"use client";

import { PackageFilterState, TourFilterGroup } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Search = getIcon("Search");
const ChevronDown = getIcon("ChevronDown");

export default function FilterSidebar({
  groups,
  value,
  onChange,
  onClear,
}: {
  groups: TourFilterGroup[];
  value: PackageFilterState;
  onChange: (next: PackageFilterState) => void;
  onClear: () => void;
}) {
  const patch = (next: Partial<PackageFilterState>) =>
    onChange({ ...value, ...next });

  const toggleList = (
    key: "scope" | "budgets" | "offers",
    id: string,
    on: boolean
  ) =>
    patch({
      [key]: on
        ? [...value[key], id]
        : value[key].filter((item) => item !== id),
    } as Partial<PackageFilterState>);

  const selectValue = (groupId: string) => {
    switch (groupId) {
      case "region":
        return value.region;
      case "duration":
        return value.duration;
      case "month":
        return value.month;
      case "theme":
        return value.theme;
      case "rating":
        return value.rating;
      default:
        return "";
    }
  };

  const setSelect = (groupId: string, next: string) => {
    switch (groupId) {
      case "region":
        return patch({ region: next });
      case "duration":
        return patch({ duration: next });
      case "month":
        return patch({ month: next });
      case "theme":
        return patch({ theme: next });
      case "rating":
        return patch({ rating: next });
    }
  };

  const isChecked = (groupId: string, id: string) => {
    if (groupId === "destination") return value.scope.includes(id);
    if (groupId === "budget") return value.budgets.includes(id);
    if (groupId === "offer") return value.offers.includes(id);
    return false;
  };

  const setChecked = (groupId: string, id: string, on: boolean) => {
    if (groupId === "destination") return toggleList("scope", id, on);
    if (groupId === "budget") return toggleList("budgets", id, on);
    if (groupId === "offer") return toggleList("offers", id, on);
  };

  return (
    <aside className="min-w-0">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="font-display text-lg font-bold text-ink">
          Filter Packages
        </h2>

        <div className="mt-3 flex flex-col divide-y divide-line">
          {groups.map((group) => (
            <div key={group.id} className="py-4">
              <h3 className="text-sm font-semibold text-ink">{group.label}</h3>

              <div className="mt-3 flex flex-col gap-3">
                {group.controls.map((control, index) => {
                  if (control.kind === "search") {
                    return (
                      <span
                        key="search"
                        className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5"
                      >
                        <Search size={15} className="shrink-0 text-body" />
                        <input
                          type="text"
                          aria-label={control.placeholder}
                          placeholder={control.placeholder}
                          value={value.search}
                          onChange={(e) => patch({ search: e.target.value })}
                          className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
                        />
                      </span>
                    );
                  }

                  if (control.kind === "select") {
                    return (
                      <span key="select" className="relative block">
                        <select
                          aria-label={group.label}
                          value={selectValue(group.id)}
                          onChange={(e) => setSelect(group.id, e.target.value)}
                          className="w-full appearance-none rounded-xl border border-line bg-white py-2.5 pl-3 pr-9 text-sm text-ink focus:outline-none"
                        >
                          {control.options.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={15}
                          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-body"
                        />
                      </span>
                    );
                  }

                  if (control.kind === "checkboxes") {
                    return (
                      <ul key="checkboxes" className="flex flex-col gap-2.5">
                        {control.options.map((option) => (
                          <li key={option.id}>
                            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-body">
                              <input
                                type="checkbox"
                                checked={isChecked(group.id, option.id)}
                                onChange={(e) =>
                                  setChecked(
                                    group.id,
                                    option.id,
                                    e.target.checked
                                  )
                                }
                                className="h-4 w-4 shrink-0 accent-tours-purple"
                              />
                              {option.label}
                            </label>
                          </li>
                        ))}
                      </ul>
                    );
                  }

                  return (
                    <div key={`range-${index}`}>
                      <input
                        type="range"
                        aria-label={`${group.label} maximum`}
                        min={control.min}
                        max={control.max}
                        step={control.step}
                        value={value.maxPrice}
                        onChange={(e) =>
                          patch({ maxPrice: Number(e.target.value) })
                        }
                        className="w-full accent-tours-purple"
                      />
                      <div className="mt-1 flex items-center justify-between text-xs text-body">
                        <span>{control.minLabel}</span>
                        <span className="font-semibold text-ink">
                          Up to &#8377;
                          {value.maxPrice.toLocaleString("en-IN")}
                        </span>
                        <span>{control.maxLabel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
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
