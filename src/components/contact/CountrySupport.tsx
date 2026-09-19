import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import RegionFlag from "@/components/contact/RegionFlag";
import { countrySupport } from "@/data/site";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");
const ArrowRight = getIcon("ArrowRight");

const LIVE_BADGE = { background: "#e6f4ea", color: "#0e7a3c" };
const REQUEST_BADGE = { background: "#fdeee2", color: "#c2410c" };

export default function CountrySupport() {
  return (
    <section id="live-assistance" className="bg-white pb-16 pt-2">
      <Container>
        <SectionTitle
          title="Live Assistance by Country"
          description="Select your destination country to connect with our local experts"
        />

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {countrySupport.map((country) => {
            const badge = country.live ? LIVE_BADGE : REQUEST_BADGE;
            return (
              <div
                key={country.id}
                className="flex flex-col rounded-2xl border border-contact-line bg-white p-5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <RegionFlag code={country.code} />
                  <span className="text-base font-bold text-ink">
                    {country.country}
                  </span>
                </span>

                <span
                  className="mt-3 w-fit rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={badge}
                >
                  {country.live ? "Live Now" : "On Request"}
                </span>

                <p className="mt-3 text-sm leading-relaxed text-body">
                  {country.description}
                </p>

                <ul className="mt-4 flex flex-1 flex-col divide-y divide-contact-line border-t border-contact-line">
                  {country.options.map((option) => {
                    const Icon = getIcon(option.icon);
                    return (
                      <li key={option.id}>
                        <a
                          href="#live-assistance"
                          className="flex items-center gap-2.5 py-3"
                        >
                          <Icon
                            size={17}
                            className="shrink-0"
                            style={{ color: country.accent }}
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-ink">
                              {option.title}
                            </span>
                            <span className="block text-xs text-body">
                              {option.detail}
                            </span>
                          </span>
                          <ChevronRight
                            size={15}
                            className="ml-auto shrink-0 text-body/70"
                          />
                        </a>
                      </li>
                    );
                  })}
                </ul>

                <button
                  type="button"
                  style={{ borderColor: country.accent, color: country.accent }}
                  className="mt-4 flex items-center justify-center gap-2 rounded-xl border-[1.5px] bg-white px-4 py-3 text-sm font-semibold transition-colors hover:bg-contact-tint"
                >
                  {country.action}
                  <ArrowRight size={15} />
                </button>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
