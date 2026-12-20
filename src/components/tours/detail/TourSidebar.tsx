import TourBookingCard from "@/components/tours/detail/TourBookingCard";
import type { TourDetail } from "@/types/travel";
import { packageTrustStrip } from "@/data/site";
import { getIcon } from "@/lib/icons";

const Phone = getIcon("Phone");
const Download = getIcon("Download");

const whyBookAccents = [
  "text-emerald-600",
  "text-tours-purple",
  "text-emerald-600",
  "text-sky-600",
  "text-sky-600",
];

export default function TourSidebar({
  detail,
  isAuthenticated,
  bookingNotice,
}: {
  detail: TourDetail;
  isAuthenticated: boolean;
  bookingNotice?: string | null;
}) {
  const { needHelp } = detail;
  const phoneHref = needHelp.phone.replace(/[^0-9+]/g, "");

  return (
    <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
      <TourBookingCard
        detail={detail}
        isAuthenticated={isAuthenticated}
        notice={bookingNotice}
      />

      {detail.brochureUrl && (
        <a
          href={detail.brochureUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink shadow-sm transition-colors hover:bg-cream"
        >
          <Download size={16} className="text-tours-purple" />
          Download Brochure
        </a>
      )}

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h3 className="font-display text-base font-bold text-ink">
          Why book with MGR Global Connect?
        </h3>
        <ul className="mt-4 flex flex-col gap-3">
          {packageTrustStrip.map((point, index) => {
            const Icon = getIcon(point.icon);
            return (
              <li
                key={point.id}
                className="flex items-center gap-3 text-sm text-ink"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream ${whyBookAccents[index] ?? "text-tours-purple"}`}
                >
                  <Icon size={15} />
                </span>
                {point.title}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h3 className="font-display text-base font-bold text-ink">
          {needHelp.title}
        </h3>
        <p className="mt-2 text-xs text-body">{needHelp.subtitle}</p>
        {needHelp.phone && (
          <a
            href={`tel:${phoneHref}`}
            className="mt-2 flex items-center gap-2 text-sm font-bold text-ink"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Phone size={13} />
            </span>
            {needHelp.phone}
          </a>
        )}
        {needHelp.hours && (
          <p className="mt-1.5 text-xs text-body">{needHelp.hours}</p>
        )}
      </div>
    </aside>
  );
}
