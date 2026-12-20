"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/ui/Spinner";
import { adminSearch } from "@/server/actions/admin";
import { getIcon } from "@/lib/icons";
import type { AdminSearchItem, AdminSearchResults } from "@/types/admin";

const Search = getIcon("Search");

const EMPTY_RESULTS: AdminSearchResults = {
  bookings: [],
  trips: [],
  users: [],
  enquiries: [],
};

const GROUPS: Array<{ key: keyof AdminSearchResults; label: string }> = [
  { key: "bookings", label: "Bookings" },
  { key: "trips", label: "Trips" },
  { key: "users", label: "Users" },
  { key: "enquiries", label: "Enquiries" },
];

export default function AdminSearch() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AdminSearchResults>(EMPTY_RESULTS);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = query.trim();

  useEffect(() => {
    if (!trimmed) return;

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      try {
        const result = await adminSearch(trimmed);
        if (cancelled) return;
        if (result.ok) {
          setResults(result.data);
        } else {
          setResults(EMPTY_RESULTS);
          setError(result.error);
        }
      } catch {
        if (!cancelled) {
          setResults(EMPTY_RESULTS);
          setError("Search failed. Please try again.");
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmed]);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const allItems: AdminSearchItem[] = GROUPS.flatMap(
    (group) => results[group.key]
  );

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <div ref={containerRef} className="relative hidden max-w-md flex-1 md:block">
      <Search
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        type="search"
        value={query}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          if (!next.trim()) {
            setResults(EMPTY_RESULTS);
            setOpen(false);
            setSearching(false);
            setError(null);
          } else {
            setSearching(true);
            setOpen(true);
            setError(null);
          }
        }}
        onFocus={() => {
          if (trimmed) setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            const first = allItems[0];
            if (first && !searching) go(first.href);
          }
        }}
        role="combobox"
        aria-expanded={open}
        aria-controls="admin-search-results"
        aria-autocomplete="list"
        aria-label="Search admin records"
        placeholder="Search bookings, trips, users, enquiries…"
        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
      />
      {searching && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
          <Spinner size={15} />
        </span>
      )}

      {open && trimmed && (
        <div
          id="admin-search-results"
          role="listbox"
          className="absolute left-0 top-full z-50 mt-2 max-h-[26rem] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl"
        >
          {searching && allItems.length === 0 && (
            <p className="px-3 py-4 text-sm text-slate-500">Searching…</p>
          )}

          {!searching && error && (
            <p role="alert" className="px-3 py-4 text-sm text-red-600">
              {error}
            </p>
          )}

          {!searching && !error && allItems.length === 0 && (
            <p className="px-3 py-4 text-sm text-slate-500">
              No results for “{trimmed}”
            </p>
          )}

          {!searching &&
            !error &&
            GROUPS.map((group) => {
              const items = results[group.key];
              if (items.length === 0) return null;
              return (
                <div key={group.key} className="mb-1 last:mb-0">
                  <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    {group.label}
                  </p>
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected="false"
                      onClick={() => go(item.href)}
                      className="flex w-full flex-col rounded-xl px-3 py-2 text-left transition-colors hover:bg-slate-50"
                    >
                      <span className="truncate text-sm font-semibold text-slate-800">
                        {item.label}
                      </span>
                      <span className="truncate text-xs text-slate-500">
                        {item.sublabel}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
