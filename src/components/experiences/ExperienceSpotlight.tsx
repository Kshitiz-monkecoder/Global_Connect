import Image from "next/image";
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import SectionTitle from "@/components/ui/SectionTitle";
import { experienceTypeFilters, experiences, whyBookPoints } from "@/data/site";
import { getIcon } from "@/lib/icons";

const Star = getIcon("Star");
const Clock = getIcon("Clock");
const Users = getIcon("Users");
const MapPin = getIcon("MapPin");

export default function ExperienceSpotlight() {
  const spotlight = experiences.find((experience) => experience.featured);
  if (!spotlight) return null;

  const accent =
    experienceTypeFilters.find((filter) => filter.id === spotlight.type)
      ?.accent ?? "#123322";

  return (
    <section className="bg-cream py-16">
      <Container>
        <SectionTitle
          eyebrow="Signature"
          title="Experience of the Moment"
          description="Our most-loved pick this month, chosen by our travel experts."
        />

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-stretch">
          <div className="relative h-[340px] w-full overflow-hidden rounded-2xl shadow-lg sm:h-[400px] lg:h-auto lg:min-h-[400px]">
            <Image
              src={spotlight.image}
              alt={spotlight.title}
              fill
              sizes="(max-width: 1024px) 100vw, 780px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />

            <span
              style={{ backgroundColor: accent }}
              className="absolute left-4 top-4 rounded-md px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white shadow"
            >
              {spotlight.type}
            </span>

            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 p-5 sm:p-6">
              <h3 className="font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                {spotlight.title}
              </h3>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/85">
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} />
                  {spotlight.destination}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={14} />
                  {spotlight.duration}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users size={14} />
                  {spotlight.groupSize}
                </span>
                <span className="flex items-center gap-1.5">
                  <Star size={13} className="fill-brand-gold text-brand-gold" />
                  {spotlight.rating}/5
                  <span className="text-white/70">({spotlight.reviewCount})</span>
                </span>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
                <div>
                  <span className="block text-[11px] text-white/70">From</span>
                  <p className="font-display text-2xl font-bold text-white">
                    &#8377;{spotlight.price}
                    <span className="ml-2 text-sm font-medium text-white/60 line-through">
                      &#8377;{spotlight.originalPrice}
                    </span>
                  </p>
                  <span className="block text-[11px] text-white/70">Per Person</span>
                </div>

                <Button href="/tours" variant="gold" shape="rounded" size="md">
                  Book This Experience
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-5 rounded-2xl border border-line bg-white p-6 shadow-sm">
            <h3 className="font-display text-lg font-bold text-ink">
              Why book with MGR Global Connect?
            </h3>
            <ul className="flex flex-col gap-4">
              {whyBookPoints.map((point) => {
                const Icon = getIcon(point.icon);
                return (
                  <li
                    key={point.id}
                    className="flex items-start gap-3 text-sm leading-relaxed text-body"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/10 text-brand-gold-dark">
                      <Icon size={16} />
                    </span>
                    {point.text}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
