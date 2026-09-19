import Image from "next/image";
import { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");

export default function TourItinerary({ detail }: { detail: TourDetail }) {
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
          Itinerary
        </h2>
        <button
          type="button"
          className="flex items-center gap-1 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark"
        >
          View Detailed Itinerary
          <ChevronRight size={14} />
        </button>
      </div>

      <ol className="relative mt-5 flex flex-col gap-4 border-l border-line pl-5 sm:pl-7">
        {detail.itinerary.map((day, index) => (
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

            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm sm:flex-row sm:items-start sm:p-4">
              <span className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-36">
                <Image
                  src={day.image}
                  alt={day.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 144px"
                  className="object-cover"
                />
              </span>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-body">
                  {day.day}
                </p>
                <h3 className="mt-0.5 text-sm font-bold text-ink sm:text-base">
                  {day.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-body sm:text-sm">
                  {day.description}
                </p>
                {day.overnight && (
                  <p className="mt-2 text-xs font-medium text-tours-purple">
                    {day.overnight}
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
