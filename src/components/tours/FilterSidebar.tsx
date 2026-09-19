"use client";

import { useState } from "react";
import { TourFilterGroup } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Search = getIcon("Search");
const ChevronDown = getIcon("ChevronDown");

export default function FilterSidebar({ groups }: { groups: TourFilterGroup[] }) {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    groups.forEach((group) =>
      group.controls.forEach((control) => {
        if (control.kind === "checkboxes") {
          control.options.forEach((option) => {
            initial[option.id] = Boolean(option.checked);
          });
        }
      })
    );
    return initial;
  });

  return (
    <aside className="min-w-0">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="font-display text-lg font-bold text-ink">Filter Packages</h2>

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
                          defaultValue={control.value}
                          className="w-full appearance-none rounded-xl border border-line bg-white py-2.5 pl-3 pr-9 text-sm text-ink focus:outline-none"
                        >
                          <option>{control.value}</option>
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
                                checked={checked[option.id] ?? false}
                                onChange={(e) =>
                                  setChecked((prev) => ({
                                    ...prev,
                                    [option.id]: e.target.checked,
                                  }))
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
                        aria-label={`${group.label} range`}
                        min={0}
                        max={100}
                        defaultValue={45}
                        className="w-full accent-tours-purple"
                      />
                      <div className="mt-1 flex items-center justify-between text-xs text-body">
                        <span>{control.min}</span>
                        <span>{control.max}</span>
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
          onClick={() => setChecked({})}
          className="mt-2 w-full rounded-xl border border-tours-purple/40 px-4 py-2.5 text-sm font-semibold text-tours-purple transition-colors hover:bg-tours-purple-soft"
        >
          Clear All Filters
        </button>
      </div>
    </aside>
  );
}
