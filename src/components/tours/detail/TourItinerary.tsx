"use client";

import { useState } from "react";
import Image from "next/image";
import type { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronDown = getIcon("ChevronDown");

export default function TourItinerary({ detail }: { detail: TourDetail }) {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(detail.itinerary.map((day) => day.id))
  );

  if (detail.itinerary.length === 0) return null;

  const allExpanded = detail.itinerary.every((day) => expanded.has(day.id));

  const toggleAll = () => {
    setExpanded(
      allExpanded ? new Set() : new Set(detail.itinerary.map((day) => day.id))
    );
  };

  const toggleDay = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
          Itinerary
        </h2>
        <button
          type="button"
          onClick={toggleAll}
          className="text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark"
        >
          {allExpanded ? "Collapse all days" : "Expand all days"}
        </button>
      </div>

      <ol className="relative mt-5 flex flex-col gap-4 border-l border-line pl-5 sm:pl-7">
        {detail.itinerary.map((day, index) => {
          const open = expanded.has(day.id);
          const panelId = `itinerary-${day.id}`;
          return (
            <li key={day.id} className="relative">
              <span
                className={`absolute -left-[27px] top-6 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 sm:-left-[35px] ${
                  index === 0
                    ? "border-tours-purple bg-tours-purple"
                    : "border-tours-purple/35 bg-white"
                }`}
              >
                {index === 0 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </span>

              <div
                className={`flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm sm:p-4 ${
                  day.image ? "sm:flex-row sm:items-start" : ""
                }`}
              >
                {day.image && (
                  <span className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-36">
                    <Image
                      src={day.image}
                      alt={`${day.title} - ${day.day}`}
                      fill
                      sizes="(max-width: 640px) 100vw, 144px"
                      className="object-cover"
                    />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggleDay(day.id)}
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <span>
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-body">
                        {day.day}
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-ink sm:text-base">
                        {day.title}
                      </span>
                    </span>
                    <ChevronDown
                      size={16}
                      className={`mt-1 shrink-0 text-body transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {open && (
                    <div id={panelId}>
                      {day.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-body sm:text-sm">
                          {day.description}
                        </p>
                      )}
                      {day.overnight && (
                        <p className="mt-2 text-xs font-medium text-tours-purple">
                          {day.overnight}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
