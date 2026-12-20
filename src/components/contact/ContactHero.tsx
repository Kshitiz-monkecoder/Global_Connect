import Image from "next/image";
import Container from "@/components/layout/Container";
import { contactFeatures, liveRegions } from "@/data/site";
import { getIcon } from "@/lib/icons";

const STATUS = {
  live: { label: "Live", dot: "#007600" },
  request: { label: "On Request", dot: "#ea580c" },
};

export default function ContactHero() {
  return (
    <section className="bg-white pb-16 pt-8">
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-contact-tint px-4 py-2 text-sm font-semibold text-contact-green ring-1 ring-contact-line">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-contact-live opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-contact-live" />
              </span>
              We&apos;re Online 24x7
            </span>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.1] text-ink sm:text-5xl">
              Live Assistance,
              <br />
              <span className="text-contact-green">Anytime, Anywhere</span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-body">
              Our travel experts are available round the clock to help you
              before, during and after your trip.
            </p>

            <ul className="mt-7 flex flex-col gap-4 sm:flex-row sm:gap-6">
              {contactFeatures.map((feature) => {
                const Icon = getIcon(feature.icon);
                return (
                  <li key={feature.id} className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-contact-tint text-contact-green ring-1 ring-contact-line">
                      <Icon size={18} />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">
                        {feature.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-body">
                        {feature.description}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-3xl border border-contact-line bg-white p-5 shadow-sm sm:p-6">
            <div className="relative aspect-[2/1] w-full">
              <Image
                src="/images/world-map-dots.svg"
                alt="MGR Global Connect live assistance coverage around the world"
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 620px"
                className="object-contain"
              />

              {liveRegions.map((region) => {
                const status = region.live ? STATUS.live : STATUS.request;
                const placement = {
                  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
                  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
                  left: "right-full top-1/2 mr-2 -translate-y-1/2",
                  right: "left-full top-1/2 ml-2 -translate-y-1/2",
                }[region.placement];

                return (
                  <span
                    key={region.id}
                    aria-hidden="true"
                    style={{ left: `${region.x}%`, top: `${region.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <span
                      className="block h-2.5 w-2.5 rounded-full ring-[3px] ring-white"
                      style={{ backgroundColor: status.dot }}
                    />
                    <span
                      className={`absolute hidden whitespace-nowrap rounded-md bg-white/95 px-2 py-1 text-[10px] font-semibold leading-none text-ink shadow-sm ring-1 ring-contact-line sm:block lg:text-xs ${placement}`}
                    >
                      {region.label}
                    </span>
                  </span>
                );
              })}
            </div>

            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-contact-line pt-5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {liveRegions.map((region) => {
                const status = region.live ? STATUS.live : STATUS.request;
                return (
                  <li
                    key={region.id}
                    className="flex min-w-0 items-center gap-2 text-xs text-body"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: status.dot }}
                    />
                    <span className="truncate">{region.label}</span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 flex items-center justify-center gap-8 border-t border-contact-line pt-5 text-sm text-body">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-contact-live" />
                Live Now
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
                On Request
              </span>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
