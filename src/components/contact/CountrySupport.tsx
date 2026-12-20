import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import RegionFlag from "@/components/contact/RegionFlag";
import { getIcon } from "@/lib/icons";
import type { ContactSettings } from "@/lib/site-settings";

const ChevronRight = getIcon("ChevronRight");
const ArrowRight = getIcon("ArrowRight");

const LIVE_BADGE = { background: "#e6f4ea", color: "#0e7a3c" };

export default function CountrySupport({ contact }: { contact: ContactSettings }) {
  const countries = [
    {
      id: "india",
      country: "India",
      code: "IN",
      description: "Our experts are online and ready to help you.",
      accent: "#0e7a3c",
      options: [
        { id: "chat", title: "Live Chat", detail: "Chat instantly", icon: "MessageSquare", href: `/contact` },
        {
          id: "call",
          title: "Call Us",
          detail: contact.phone || "Call our team",
          icon: "Phone",
          href: contact.phone ? `tel:${contact.phone.replace(/[^0-9+]/g, "")}` : "/contact",
        },
        {
          id: "whatsapp",
          title: "WhatsApp",
          detail: contact.whatsapp || "Chat on WhatsApp",
          icon: "WhatsApp",
          href: contact.whatsapp
            ? `https://wa.me/${contact.whatsapp.replace(/[^0-9]/g, "")}`
            : "/contact",
        },
      ],
    },
    {
      id: "japan",
      country: "Japan",
      code: "JP",
      description: "Our experts are online and ready to help you.",
      accent: "#bc002d",
      options: [
        { id: "chat", title: "Live Chat", detail: "Chat instantly", icon: "MessageSquare", href: `/contact` },
        {
          id: "call",
          title: "Call Us",
          detail: contact.phone || "Call our team",
          icon: "Phone",
          href: contact.phone ? `tel:${contact.phone.replace(/[^0-9+]/g, "")}` : "/contact",
        },
        {
          id: "email",
          title: "Email Us",
          detail: contact.supportEmail,
          icon: "Mail",
          href: `mailto:${contact.supportEmail}`,
        },
      ],
    },
  ];

  return (
    <section id="live-assistance" className="bg-white pb-16 pt-2">
      <Container>
        <SectionTitle
          title="Live Assistance by Country"
          description="Select your destination country to connect with our local experts"
        />

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {countries.map((country) => (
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
                style={LIVE_BADGE}
              >
                Live Now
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
                        href={option.href}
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
                          <span className="block break-words text-xs text-body">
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

              <a
                href={contact.phone ? `tel:${contact.phone.replace(/[^0-9+]/g, "")}` : "/contact"}
                style={{ borderColor: country.accent, color: country.accent }}
                className="mt-4 flex items-center justify-center gap-2 rounded-xl border-[1.5px] bg-white px-4 py-3 text-sm font-semibold transition-colors hover:bg-contact-tint"
              >
                Connect Now
                <ArrowRight size={15} />
              </a>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
