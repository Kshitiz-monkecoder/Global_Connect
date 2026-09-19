import Image from "next/image";
import TourBookingCard from "@/components/tours/detail/TourBookingCard";
import { TourDetail, TourPackage } from "@/types/travel";
import { packageTrustStrip } from "@/data/site";
import { getIcon } from "@/lib/icons";

const Phone = getIcon("Phone");

const whyBookAccents = [
  "text-emerald-600",
  "text-tours-purple",
  "text-emerald-600",
  "text-sky-600",
  "text-sky-600",
];

export default function TourSidebar({
  detail,
  pkg,
}: {
  detail: TourDetail;
  pkg: TourPackage;
}) {
  return (
    <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
      <TourBookingCard detail={detail} pkg={pkg} />

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h3 className="font-display text-base font-bold text-ink">
          Why book with Global Connect?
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
          {detail.needHelp.title}
        </h3>
        <div className="mt-3 flex items-center gap-4">
          <div className="min-w-0">
            <p className="text-xs text-body">{detail.needHelp.subtitle}</p>
            <a
              href={`tel:${detail.needHelp.phone.replace(/[^0-9+]/g, "")}`}
              className="mt-1.5 flex items-center gap-2 text-sm font-bold text-ink"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Phone size={13} />
              </span>
              {detail.needHelp.phone}
            </a>
            <p className="mt-1.5 text-xs text-body">{detail.needHelp.hours}</p>
          </div>
          <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-tours-purple-soft">
            <Image
              src={detail.needHelp.image}
              alt="Travel expert"
              fill
              sizes="64px"
              className="object-cover"
            />
          </span>
        </div>
      </div>
    </aside>
  );
}
