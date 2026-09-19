import { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const ChevronDown = getIcon("ChevronDown");

export default function TourOverview({ detail }: { detail: TourDetail }) {
  return (
    <section>
      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
        {detail.aboutHeading}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-body">{detail.about}</p>
      <button
        type="button"
        className="mt-2 flex items-center gap-1 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark"
      >
        Read More
        <ChevronDown size={14} />
      </button>

      <h3 className="mt-7 font-display text-lg font-bold text-ink sm:text-xl">
        Highlights
      </h3>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {detail.highlights.map((highlight) => {
          const Icon = getIcon(highlight.icon);
          return (
            <li key={highlight.label} className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-tours-purple-soft text-tours-purple">
                <Icon size={17} />
              </span>
              <span className="text-xs font-medium leading-snug text-ink">
                {highlight.label}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
