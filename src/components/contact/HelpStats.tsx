import Container from "@/components/layout/Container";
import { helpStats } from "@/data/site";
import { getIcon } from "@/lib/icons";

const Headphones = getIcon("Headphones");

export default function HelpStats() {
  return (
    <section className="bg-contact-tint py-16">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex items-start gap-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-contact-green text-white">
              <Headphones size={26} />
            </span>
            <div>
              <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
                Still need help?
              </h2>
              <p className="mt-3 max-w-lg text-base leading-relaxed text-body">
                We&apos;re here for you, anytime and anywhere. Connect with our
                experts 24x7 for a smooth and hassle-free journey.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:gap-10">
            {helpStats.map((stat) => {
              const Icon = getIcon(stat.icon);
              return (
                <div key={stat.id} className="flex flex-col items-center text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-contact-green ring-1 ring-contact-line">
                    <Icon size={22} />
                  </span>
                  <dt className="mt-3 font-display text-2xl font-bold text-ink">
                    {stat.value}
                  </dt>
                  <dd className="mt-1 text-sm text-body">{stat.label}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </Container>
    </section>
  );
}
