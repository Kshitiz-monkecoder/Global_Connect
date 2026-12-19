"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/layout/Container";
import { getIcon } from "@/lib/icons";

const Search = getIcon("Search");

export default function ToursSearchBar({
  initialQuery,
}: {
  initialQuery?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery ?? "");
  const [debouncing, setDebouncing] = useState(false);
  const [pending, startTransition] = useTransition();
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const apply = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = value.trim();
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
    params.delete("page");
    const queryString = params.toString();
    const url = queryString ? `${pathname}?${queryString}` : pathname;
    startTransition(() => {
      router.replace(url, { scroll: false });
    });
  };

  const handleChange = (value: string) => {
    setQuery(value);
    setDebouncing(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setDebouncing(false);
      apply(value);
    }, 300);
  };

  const searching = debouncing || pending;

  return (
    <div className="bg-white py-4 shadow-sm">
      <Container>
        <label className="flex w-full items-center gap-3 rounded-full border border-line bg-cream px-5 py-3">
          <Search size={17} className="shrink-0 text-body" />
          <input
            type="search"
            value={query}
            onChange={(event) => handleChange(event.target.value)}
            placeholder="Where would you like to go? Type City, Country, Theme, Tours..."
            aria-label="Search trips"
            className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
          />
          {searching && (
            <span
              aria-live="polite"
              className="shrink-0 text-xs font-semibold text-body"
            >
              Searching&hellip;
            </span>
          )}
        </label>
      </Container>
    </div>
  );
}
