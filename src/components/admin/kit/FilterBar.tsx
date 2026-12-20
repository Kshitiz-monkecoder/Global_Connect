"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { getIcon } from "@/lib/icons";
import Select from "./Select";
import Spinner from "@/components/ui/Spinner";

const Search = getIcon("Search");

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDefinition {
  key: string;
  label: string;
  type: "search" | "select" | "date";
  placeholder?: string;
  options?: FilterOption[];
  /** Select option shown for an empty value (default "All"). */
  allLabel?: string;
  className?: string;
}

export interface FilterBarProps {
  filters: FilterDefinition[];
  clearLabel?: string;
  /** Extra query keys cleared by "Clear" (e.g. `sort`, `dir`). */
  clearKeys?: string[];
  children?: ReactNode;
  className?: string;
}

/**
 * URL-driven filter bar: every change rewrites the query string (and resets
 * `page`), so filters survive reloads and are shareable.
 */
export default function FilterBar({
  filters,
  clearLabel = "Clear",
  clearKeys = [],
  children,
  className = "",
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const searchFilters = useMemo(
    () => filters.filter((filter) => filter.type === "search"),
    [filters]
  );
  const searchKeySignature = searchFilters.map((filter) => filter.key).join(",");

  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const filter of filters) {
      if (filter.type === "search") {
        initial[filter.key] = searchParams.get(filter.key) ?? "";
      }
    }
    return initial;
  });
  const lastPushedRef = useRef<Record<string, string>>({});
  const searchParamsString = searchParams.toString();

  const applyParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParamsString);
    for (const [key, value] of Object.entries(updates)) {
      const trimmed = value.trim();
      if (trimmed) params.set(key, trimmed);
      else params.delete(key);
    }
    params.delete("page");
    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  };

  // Sync local search drafts when the URL changes externally (Clear, back button).
  useEffect(() => {
    const keys = searchKeySignature ? searchKeySignature.split(",") : [];
    if (keys.length === 0) return;
    const current = new URLSearchParams(searchParamsString);
    setDrafts((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const key of keys) {
        const urlValue = current.get(key) ?? "";
        if (lastPushedRef.current[key] === urlValue) continue;
        lastPushedRef.current[key] = urlValue;
        if (next[key] !== urlValue) {
          next[key] = urlValue;
          changed = true;
        }
      }
      return changed ? next : previous;
    });
  }, [searchParamsString, searchKeySignature]);

  // Debounced search inputs (300 ms).
  useEffect(() => {
    const keys = searchKeySignature ? searchKeySignature.split(",") : [];
    if (keys.length === 0) return;

    const timers: number[] = [];
    for (const key of keys) {
      const draft = drafts[key] ?? "";
      const urlValue = searchParams.get(key) ?? "";
      if (draft.trim() === urlValue.trim()) continue;

      const timer = window.setTimeout(() => {
        lastPushedRef.current[key] = draft.trim();
        applyParams({ [key]: draft.trim() });
      }, 300);
      timers.push(timer);
    }

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts, searchKeySignature, searchParamsString]);

  const clearAll = () => {
    const params = new URLSearchParams(searchParamsString);
    for (const filter of filters) params.delete(filter.key);
    for (const key of clearKeys) params.delete(key);
    params.delete("page");
    const nextDrafts: Record<string, string> = {};
    for (const filter of searchFilters) {
      nextDrafts[filter.key] = "";
      lastPushedRef.current[filter.key] = "";
    }
    setDrafts(nextDrafts);
    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  };

  const hasActive = filters.some(
    (filter) => (searchParams.get(filter.key) ?? "").trim() !== ""
  );

  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:flex-wrap lg:items-center ${className}`.trim()}
    >
      {filters.map((filter) => {
        if (filter.type === "search") {
          return (
            <div key={filter.key} className={`relative min-w-[12rem] flex-1 ${filter.className ?? ""}`}>
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                aria-label={filter.label}
                value={drafts[filter.key] ?? ""}
                onChange={(event) =>
                  setDrafts((previous) => ({
                    ...previous,
                    [filter.key]: event.target.value,
                  }))
                }
                placeholder={filter.placeholder ?? `Search…`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
              />
            </div>
          );
        }

        if (filter.type === "date") {
          return (
            <label
              key={filter.key}
              className={`flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 ${filter.className ?? ""}`}
            >
              {filter.label}
              <input
                type="date"
                aria-label={filter.label}
                value={searchParams.get(filter.key) ?? ""}
                onChange={(event) =>
                  applyParams({ [filter.key]: event.target.value })
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700 focus:border-brand-gold focus:outline-none"
              />
            </label>
          );
        }

        return (
          <Select
            key={filter.key}
            aria-label={filter.label}
            value={searchParams.get(filter.key) ?? ""}
            onChange={(event) =>
              applyParams({ [filter.key]: event.target.value })
            }
            className={`lg:w-auto lg:min-w-[10rem] ${filter.className ?? ""}`}
          >
            <option value="">{filter.allLabel ?? filter.label}</option>
            {(filter.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        );
      })}

      {children}

      <div className="flex items-center gap-2">
        {pending && (
          <span
            role="status"
            className="flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Spinner size={13} />
            Updating…
          </span>
        )}
        <button
          type="button"
          onClick={clearAll}
          disabled={!hasActive && !pending}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {clearLabel}
        </button>
      </div>
    </div>
  );
}
