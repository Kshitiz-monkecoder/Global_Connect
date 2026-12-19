"use client";

import Link from "next/link";
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import SocialLinks from "@/components/ui/SocialLinks";
import { siteConfig, footerColumns } from "@/data/site";
import { getIcon } from "@/lib/icons";

const Phone = getIcon("Phone");
const Mail = getIcon("Mail");
const MapPin = getIcon("MapPin");
const Headphones = getIcon("Headphones");
const Send = getIcon("Send");

const contactBlocks = [
  {
    icon: Phone,
    title: "Call Us",
    lines: [siteConfig.phone, siteConfig.hours],
  },
  {
    icon: Mail,
    title: "Email Us",
    lines: [siteConfig.email, siteConfig.supportEmail],
  },
  {
    icon: MapPin,
    title: "Visit Us",
    lines: [siteConfig.address],
  },
];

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

export default function ContactSection() {
  const quickLinks = footerColumns[0];

  return (
    <section className="relative overflow-hidden bg-mist py-16">
      <ContactWatermark />

      <Container className="relative">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[260px_1fr_200px_280px]">
          <div>
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold-dark">
              <Send size={14} />
              Contact Us
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink">
              Get in Touch
            </h2>
            <span className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-px w-8 bg-brand-gold/60" />
              <span className="h-1.5 w-1.5 rounded-full bg-brand-gold" />
              <span className="h-px w-8 bg-brand-gold/60" />
            </span>
            <p className="mt-4 text-sm leading-relaxed text-body">
              We&apos;re here to help you plan the perfect trip. Reach out to
              us for bookings, custom packages or any travel assistance.
            </p>
            <Button
              href="/contact"
              variant="outline-dark"
              shape="rounded"
              size="md"
              icon={<Headphones size={16} />}
              className="mt-6"
            >
              Talk to Our Travel Expert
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
                  {block.lines.map((line) => (
                    <p key={line} className="mt-0.5 text-sm text-body">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-ink">
              {quickLinks.title}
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
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-ink">
              Stay Updated
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-body">
              Subscribe to our newsletter and get exclusive deals &amp;
              travel inspiration.
            </p>
            <form
              onSubmit={(e) => e.preventDefault()}
              className="mt-4 flex items-center gap-2"
            >
              <div className="flex flex-1 items-center gap-2 rounded-lg border border-line bg-cream px-3 py-2.5">
                <Mail size={15} className="text-body" />
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-body/70 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                aria-label="Subscribe"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-dark text-white transition-colors hover:bg-brand-dark-2"
              >
                <Send size={16} />
              </button>
            </form>

            <div className="mt-6">
              <h3 className="font-display text-base font-semibold text-ink">
                Follow Us
              </h3>
              <div className="mt-3">
                <SocialLinks variant="light" />
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
