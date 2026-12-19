import type { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

export default function TourOverview({ detail }: { detail: TourDetail }) {
  const paragraphs = detail.about
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <section>
      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
        {detail.aboutHeading}
      </h2>
      {paragraphs.length > 0 ? (
        paragraphs.map((paragraph, index) => (
          <p
            key={`${index}-${paragraph.slice(0, 24)}`}
            className="mt-3 text-sm leading-relaxed text-body"
          >
            {paragraph}
          </p>
        ))
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-body">
          No description available yet.
        </p>
      )}

      {detail.highlights.length > 0 && (
        <>
          <h3 className="mt-7 font-display text-lg font-bold text-ink sm:text-xl">
            Highlights
          </h3>
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {detail.highlights.map((highlight, index) => {
              const Icon = getIcon(highlight.icon);
              return (
                <li
                  key={`${highlight.label}-${index}`}
                  className="flex items-center gap-2.5"
                >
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
        </>
      )}
    </section>
  );
}
