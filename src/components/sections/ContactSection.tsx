"use client";

import Link from "next/link";
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import SocialLinks from "@/components/ui/SocialLinks";
import NewsletterForm from "@/components/newsletter/NewsletterForm";
import { footerColumns } from "@/data/site";
import { useLocaleContext } from "@/components/i18n/LocaleProvider";
import { getIcon } from "@/lib/icons";
import type { ContactSettings, SocialLinkSetting } from "@/lib/site-settings";

const Phone = getIcon("Phone");
const Mail = getIcon("Mail");
const MapPin = getIcon("MapPin");
const Headphones = getIcon("Headphones");
const Send = getIcon("Send");

/** Faint decorative mountain / lake / boat watermark, matching the reference. */
function ContactWatermark() {
  return (
    <svg
      viewBox="0 0 520 220"
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 right-0 hidden w-[420px] text-brand-dark/[0.05] sm:block lg:w-[520px]"
    >
      <path
        d="M40 200 L120 80 L165 140 L215 55 L270 150 L305 100 L360 200 Z"
        fill="currentColor"
      />
      <path
        d="M280 200 L330 120 L370 165 L415 90 L470 200 Z"
        fill="currentColor"
      />
      <line x1="0" y1="200" x2="520" y2="200" stroke="currentColor" strokeWidth="2" />
      <path
        d="M215 200 L235 182 L275 182 L295 200 Z"
        fill="currentColor"
      />
      <line x1="255" y1="182" x2="255" y2="168" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export default function ContactSection({
  contact,
  social,
}: {
  contact: ContactSettings;
  social: SocialLinkSetting[];
}) {
  const { t } = useLocaleContext();
  const quickLinks = footerColumns[0];
  const contactBlocks = [
    {
      icon: Phone,
      title: t.home.callUs,
      lines: [contact.phone, contact.whatsapp ? `WhatsApp: ${contact.whatsapp}` : "", contact.hours].filter(Boolean),
    },
    {
      icon: Mail,
      title: t.home.emailUs,
      lines: [contact.email, contact.supportEmail].filter(Boolean),
    },
    {
      icon: MapPin,
      title: t.home.visitUs,
      lines: [contact.address].filter(Boolean),
    },
  ];

  return (
    <section className="relative overflow-hidden bg-mist py-16">
      <ContactWatermark />

      <Container className="relative">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[260px_1fr_200px_280px]">
          <div>
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold-dark">
              <Send size={14} />
              {t.home.contactEyebrow}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink">
              {t.home.contactTitle}
            </h2>
            <span className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-px w-8 bg-brand-gold/60" />
              <span className="h-1.5 w-1.5 rounded-full bg-brand-gold" />
              <span className="h-px w-8 bg-brand-gold/60" />
            </span>
            <p className="mt-4 text-sm leading-relaxed text-body">
              {t.home.contactDescription}
            </p>
            <Button
              href="/contact"
              variant="outline-dark"
              shape="rounded"
              size="md"
              icon={<Headphones size={16} />}
              className="mt-6"
            >
              {t.home.talkToTravelExpert}
            </Button>
          </div>

          <div className="flex flex-col divide-y divide-line">
            {contactBlocks.map((block) => (
              <div key={block.title} className="flex items-start gap-4 py-4 first:pt-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-dark/5 text-brand-dark">
                  <block.icon size={18} />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold text-ink">
                    {block.title}
                  </h3>
                  {block.lines.map((line, index) => (
                    <p key={`${line}-${index}`} className="mt-0.5 text-sm text-body">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-ink">
              {t.footer.links[quickLinks.title as keyof typeof t.footer.links] ?? quickLinks.title}
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {quickLinks.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-1.5 text-sm text-body transition-colors hover:text-brand-dark"
                  >
                    <span className="font-semibold text-brand-gold-dark" aria-hidden="true">
                      &raquo;
                    </span>
                    {t.footer.links[link.label as keyof typeof t.footer.links] ?? link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-ink">
              {t.home.stayUpdated}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-body">
              {t.home.newsletterDescription}
            </p>
            <NewsletterForm variant="light" className="mt-4" />

            <div className="mt-6">
              <h3 className="font-display text-base font-semibold text-ink">
                {t.home.followUs}
              </h3>
              <div className="mt-3">
                <SocialLinks links={social} variant="light" />
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
