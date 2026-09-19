import Image from "next/image";
import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import { destinations, liveRegions } from "@/data/site";

export default function DestinationRegionMap() {
  return (
    <section className="bg-cream py-16">
      <Container>
        <SectionTitle
          eyebrow="Global Reach"
          title="Explore by Region"
          description="We plan journeys across seven regions worldwide. Every marker shows how many destinations we currently cover there."
        />

        <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-sm">
          <div className="relative aspect-[2/1] w-full">
            <Image
              src="/images/world-map-dots.svg"
              alt="Global Connect destinations around the world"
              fill
              sizes="(max-width: 1024px) 100vw, 1280px"
              className="object-contain"
            />

            {liveRegions.map((region) => {
              const count = destinations.filter(
                (destination) => destination.region === region.label
              ).length;

              const placement = {
                top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
                bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
                left: "right-full top-1/2 mr-2 -translate-y-1/2",
                right: "left-full top-1/2 ml-2 -translate-y-1/2",
              }[region.placement];

              return (
                <span
                  key={region.id}
                  style={{ left: `${region.x}%`, top: `${region.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <span className="block h-3 w-3 rounded-full bg-brand-gold ring-[3px] ring-white" />
                  <span
                    className={`absolute flex items-center gap-1.5 whitespace-nowrap rounded-md bg-white/95 px-2 py-1 text-xs font-semibold leading-none text-ink shadow-sm ring-1 ring-line ${placement}`}
                  >
                    {region.label}
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-dark/10 px-1 text-[10px] font-bold text-brand-dark">
                      {count}
                    </span>
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}
