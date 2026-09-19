import { PackageTrustPoint } from "@/types/travel";
import { getIcon } from "@/lib/icons";

export default function PackageTrustStrip({
  points,
  heading,
}: {
  points: PackageTrustPoint[];
  heading?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white px-5 py-5 shadow-sm">
      {heading && (
        <h2 className="mb-5 border-b border-line pb-4 font-display text-xl font-bold text-ink sm:text-2xl">
          {heading}
        </h2>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-line">
        {points.map((point) => {
          const Icon = getIcon(point.icon);
          return (
            <div key={point.id} className="flex items-center gap-3 lg:pl-5 lg:first:pl-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-gold/10 text-brand-gold-dark">
                <Icon size={18} />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{point.title}</p>
                <p className="text-xs text-body">{point.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
