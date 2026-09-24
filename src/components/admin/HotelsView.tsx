"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import HotelCard from "@/components/admin/HotelCard";
import HotelStatusBadge from "@/components/admin/HotelStatusBadge";
import HotelTypeBadge from "@/components/admin/HotelTypeBadge";
import { adminHotels, hotelTypes } from "@/data/admin";
import { pageList } from "@/lib/admin/pagination";
import { getIcon } from "@/lib/icons";

const Search = getIcon("Search");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");
const Filter = getIcon("Filter");
const Ellipsis = getIcon("Ellipsis");
const Star = getIcon("Star");

const PAGE_SIZE = 8;

const cities = Array.from(new Set(adminHotels.map((hotel) => hotel.city))).sort();

const RATINGS = [
  { id: "all", label: "All Ratings", min: 0 },
  { id: "4.5", label: "4.5 & up", min: 4.5 },
  { id: "4.0", label: "4.0 & up", min: 4.0 },
  { id: "3.5", label: "3.5 & up", min: 3.5 },
] as const;

type RatingId = (typeof RATINGS)[number]["id"];

const selectClass =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 focus:border-brand-gold focus:outline-none";

export default function HotelsView() {
  const [query, setQuery] = useState("");
  const [cityDraft, setCityDraft] = useState("All");
  const [typeDraft, setTypeDraft] = useState("All");
  const [ratingDraft, setRatingDraft] = useState<RatingId>("all");
  const [city, setCity] = useState("All");
  const [type, setType] = useState("All");
  const [rating, setRating] = useState<RatingId>("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minRating = RATINGS.find((item) => item.id === rating)?.min ?? 0;

    return adminHotels.filter((hotel) => {
      const matchesQuery =
        !q ||
        hotel.name.toLowerCase().includes(q) ||
        hotel.location.toLowerCase().includes(q) ||
        hotel.id.toLowerCase().includes(q);
      const matchesCity = city === "All" || hotel.city === city;
      const matchesType = type === "All" || hotel.type === type;
      const matchesRating = hotel.rating >= minRating;
      return matchesQuery && matchesCity && matchesType && matchesRating;
    });
  }, [query, city, type, rating]);

  const featured = filtered.slice(0, 4);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const pages = pageList(currentPage, totalPages);

  const applyFilters = () => {
    setCity(cityDraft);
    setType(typeDraft);
    setRating(ratingDraft);
    setPage(1);
  };

  const reset = () => {
    setQuery("");
    setCityDraft("All");
    setTypeDraft("All");
    setRatingDraft("all");
    setCity("All");
    setType("All");
    setRating("all");
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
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
            placeholder="Search hotels by name, location, or hotel ID..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={cityDraft}
          onChange={(event) => setCityDraft(event.target.value)}
          aria-label="Filter by location"
          className={selectClass}
        >
          <option value="All">All Locations</option>
          {cities.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <select
          value={typeDraft}
          onChange={(event) => setTypeDraft(event.target.value)}
          aria-label="Filter by type"
          className={selectClass}
        >
          <option value="All">All Types</option>
          {hotelTypes.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <select
          value={ratingDraft}
          onChange={(event) => setRatingDraft(event.target.value as RatingId)}
          aria-label="Filter by rating"
          className={selectClass}
        >
          {RATINGS.map((option) => (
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

      <section>
        <h2 className="font-sans text-base font-bold text-slate-900">
          Featured Hotels
        </h2>
        {featured.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
            No featured hotels match your filters.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-sans text-base font-bold text-slate-900">
            All Hotels
          </h2>
          <span
            title="Coming soon"
            className="cursor-not-allowed text-sm font-semibold text-slate-300"
          >
            View All
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 font-semibold">Hotel ID</th>
                <th className="px-4 py-3 font-semibold">Image</th>
                <th className="px-4 py-3 font-semibold">Hotel Name</th>
                <th className="px-4 py-3 font-semibold">Location</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Rating</th>
                <th className="px-4 py-3 font-semibold">Price / Night</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((hotel) => (
                <tr
                  key={hotel.id}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">
                    {hotel.id}
                  </td>
                  <td className="px-4 py-4">
                    <Image
                      src={hotel.image}
                      alt=""
                      width={56}
                      height={42}
                      className="h-[42px] w-14 rounded-lg object-cover"
                    />
                  </td>
                  <td className="px-4 py-4 font-medium text-slate-900">
                    {hotel.name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                    {hotel.location}
                  </td>
                  <td className="px-4 py-4">
                    <HotelTypeBadge type={hotel.type} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <span className="inline-flex items-center gap-1.5">
                      <Star
                        size={13}
                        className="fill-brand-gold text-brand-gold"
                      />
                      <span className="font-semibold text-slate-900">
                        {hotel.rating.toFixed(1)}
                      </span>
                      <span className="text-xs text-slate-400">
                        ({hotel.reviews})
                      </span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">
                    {hotel.price}
                  </td>
                  <td className="px-4 py-4">
                    <HotelStatusBadge status={hotel.status} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      aria-label={`Actions for ${hotel.name}`}
                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Ellipsis size={17} />
                    </button>
                  </td>
                </tr>
              ))}

              {pageRows.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-5 py-14 text-center text-sm text-slate-500"
                  >
                    No hotels match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 p-5 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing {filtered.length === 0 ? 0 : start + 1} &ndash;{" "}
            {Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}{" "}
            hotels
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

            {pages.map((value, index) =>
              value === "..." ? (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1.5 text-sm text-slate-400"
                >
                  &hellip;
                </span>
              ) : (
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
              )
            )}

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
      </section>
    </div>
  );
}
