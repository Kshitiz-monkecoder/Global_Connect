import Container from "@/components/layout/Container";
import { urgentHelpPoints } from "@/data/site";
import { getIcon } from "@/lib/icons";

const Phone = getIcon("Phone");
const Check = getIcon("Check");

function TravelWatermark() {
  return (
    <svg
      viewBox="0 0 720 200"
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 right-0 hidden h-44 w-[620px] text-ink/[0.05] lg:block"
    >
      <path d="M0 200 L120 90 L180 150 L250 60 L320 150 L390 100 L470 200 Z" fill="currentColor" />
      <path d="M420 200 L490 120 L540 165 L600 95 L720 200 Z" fill="currentColor" />
      <path
        d="M80 70 C180 20 320 20 420 62"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeDasharray="2 12"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function UrgentHelp({
  phone,
  hours,
}: {
  phone: string;
  hours?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-white py-16">
      <TravelWatermark />

      <Container className="relative">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center lg:gap-16">
          <div>
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
              Urgent travel help?
            </h2>
            <p className="mt-3 max-w-sm text-base leading-relaxed text-body">
              Call us now and get immediate assistance from our travel experts.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-contact-tint text-contact-green ring-1 ring-contact-line">
              <Phone size={24} />
            </span>
            <span>
              {phone ? (
                <a
                  href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
                  className="block font-display text-2xl font-bold text-ink"
                >
                  {phone}
                </a>
              ) : (
                <span className="block font-display text-2xl font-bold text-ink">
                  Contact our team
                </span>
              )}
              <span className="mt-0.5 block text-sm text-body">
                {hours || "Available 24x7"}
              </span>
            </span>
          </div>

          <ul className="flex flex-col gap-3">
            {urgentHelpPoints.map((point) => (
              <li key={point} className="flex items-center gap-3 text-base text-ink">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-contact-tint text-contact-green">
                  <Check size={14} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
