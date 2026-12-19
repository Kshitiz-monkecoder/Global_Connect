import type { TourDetail } from "@/types/travel";
import { getIcon } from "@/lib/icons";

const Check = getIcon("Check");
const X = getIcon("X");

export default function TourInclusions({ detail }: { detail: TourDetail }) {
  const hasInclusions = detail.inclusions.length > 0;
  const hasExclusions = detail.exclusions.length > 0;

  if (!hasInclusions && !hasExclusions) return null;

  return (
    <div
      className={`grid grid-cols-1 gap-5 ${
        hasInclusions && hasExclusions ? "md:grid-cols-2" : ""
      }`}
    >
      {hasInclusions && (
        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <h3 className="font-display text-lg font-bold text-ink">
            Inclusions
          </h3>
          <ul className="mt-4 flex flex-col gap-3">
            {detail.inclusions.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-body">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasExclusions && (
        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <h3 className="font-display text-lg font-bold text-ink">
            Exclusions
          </h3>
          <ul className="mt-4 flex flex-col gap-3">
            {detail.exclusions.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-body">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-500">
                  <X size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
