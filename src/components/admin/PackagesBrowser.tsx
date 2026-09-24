"use client";

import { useMemo, useState } from "react";
import PackageCard from "@/components/admin/PackageCard";
import { adminPackages, packageCategories } from "@/data/admin";
import { getIcon } from "@/lib/icons";

const Search = getIcon("Search");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");
const Filter = getIcon("Filter");

const PAGE_SIZE = 6;

const SORTS = [
  { id: "popular", label: "Sort by: Popular" },
  { id: "rating", label: "Sort by: Rating" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
] as const;

type SortId = (typeof SORTS)[number]["id"];

const countries = Array.from(
  new Set(adminPackages.map((pkg) => pkg.country))
).sort();

const selectClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 focus:border-brand-gold focus:outline-none";

export default function PackagesBrowser() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All Packages");
  const [categoryDraft, setCategoryDraft] = useState("All Packages");
  const [country, setCountry] = useState("All");
  const [countryDraft, setCountryDraft] = useState("All");
  const [sort, setSort] = useState<SortId>("popular");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = adminPackages.filter((pkg) => {
      const matchesQuery =
        !q ||
        pkg.title.toLowerCase().includes(q) ||
        pkg.destination.toLowerCase().includes(q) ||
        pkg.country.toLowerCase().includes(q);
      const matchesCategory =
        category === "All Packages" || pkg.category === category;
      const matchesCountry = country === "All" || pkg.country === country;
      return matchesQuery && matchesCategory && matchesCountry;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "rating":
          return b.rating - a.rating;
        case "price-asc":
          return a.priceValue - b.priceValue;
        case "price-desc":
          return b.priceValue - a.priceValue;
        default:
          return b.reviews - a.reviews;
      }
    });
  }, [query, category, country, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  const selectCategory = (value: string) => {
    setCategory(value);
    setCategoryDraft(value);
    setPage(1);
  };

  const applyFilters = () => {
    setCategory(categoryDraft);
    setCountry(countryDraft);
    setPage(1);
  };

  const reset = () => {
    setQuery("");
    setCategory("All Packages");
    setCategoryDraft("All Packages");
    setCountry("All");
    setCountryDraft("All");
    setSort("popular");
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {packageCategories.map((tab) => {
          const active = category === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => selectCategory(tab)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-brand-dark text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search packages by name, destination..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={countryDraft}
          onChange={(event) => setCountryDraft(event.target.value)}
          aria-label="Filter by destination"
          className={selectClass}
        >
          <option value="All">All Destinations</option>
          {countries.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <select
          value={categoryDraft}
          onChange={(event) => setCategoryDraft(event.target.value)}
          aria-label="Filter by type"
          className={selectClass}
        >
          {packageCategories.map((option) => (
            <option key={option} value={option}>
              {option === "All Packages" ? "All Types" : option}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(event) => setSort(event.target.value as SortId)}
          aria-label="Sort packages"
          className={selectClass}
        >
          {SORTS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-50"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={applyFilters}
            className="flex items-center gap-2 rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2"
          >
            <Filter size={15} />
            Filter
          </button>
        </div>
      </div>

      {pageRows.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {pageRows.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
          No packages match your filters.
        </div>
      )}

      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row">
        <p className="text-sm text-slate-500">
          Showing {filtered.length === 0 ? 0 : start + 1} -{" "}
          {Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}{" "}
          packages
        </p>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPage(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Previous page"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>

          {pages.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setPage(value)}
              aria-current={value === currentPage ? "page" : undefined}
              className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition-colors ${
                value === currentPage
                  ? "bg-brand-dark text-white"
                  : "border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {value}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Next page"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
