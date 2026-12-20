import Link from "next/link";
import Container from "@/components/layout/Container";
import SocialLinks from "@/components/ui/SocialLinks";
import NewsletterForm from "@/components/newsletter/NewsletterForm";
import { footerColumns, paymentMethods } from "@/data/site";
import { getDisplayCurrency } from "@/lib/currency";
import { getActiveCountries, getTopTrips } from "@/server/queries/catalog";
import { getSiteSettings } from "@/server/queries/site-settings";

export default async function Footer() {
  const currency = await getDisplayCurrency();
  const popularTours = footerColumns[1];
  const [countries, topTrips, settings] = await Promise.all([
    getActiveCountries(currency),
    getTopTrips(3, currency),
    getSiteSettings(),
  ]);
  const year = new Date().getFullYear();
  const { contact, social } = settings;

  const destinationLinks = [
    ...countries.slice(0, 2).map((country) => ({
      label: country.name,
      href: `/destinations/${country.slug}`,
    })),
    ...topTrips.map((trip) => ({
      label: trip.title,
      href: `/tours/${trip.slug}`,
    })),
  ];

  return (
    <footer className="mt-auto bg-brand-dark text-white">
      <Container className="py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            <span className="flex items-center gap-2.5">
              <svg width="30" height="26" viewBox="0 0 34 30" fill="none" aria-hidden="true">
                <path d="M17 0L34 30H24.5L17 16.5L9.5 30H0L17 0Z" fill="currentColor" className="text-white" />
                <path d="M17 9L26 26H21L17 18.5L13 26H8L17 9Z" fill="var(--color-brand-gold)" />
              </svg>
              <span className="flex flex-col leading-none">
                <span className="whitespace-nowrap font-sans text-lg font-bold tracking-wide">
                  {contact.name.toUpperCase()}
                </span>
                <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.25em] text-white/60">
                  {contact.tagline || settings.hero.eyebrow}
                </span>
              </span>
            </span>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/65">
              {contact.name} is a boutique travel company crafting handpicked
              journeys across India and Japan, one trip at a time.
            </p>

            {(contact.phone || contact.email || contact.address || contact.hours) && (
              <ul className="mt-5 flex flex-col gap-1.5 text-sm text-white/65">
                {contact.phone && (
                  <li>
                    <a
                      href={`tel:${contact.phone.replace(/[^0-9+]/g, "")}`}
                      className="transition-colors hover:text-brand-gold-light"
                    >
                      {contact.phone}
                    </a>
                  </li>
                )}
                {contact.email && (
                  <li>
                    <a
                      href={`mailto:${contact.email}`}
                      className="transition-colors hover:text-brand-gold-light"
                    >
                      {contact.email}
                    </a>
                  </li>
                )}
                {contact.address && <li>{contact.address}</li>}
                {contact.hours && <li>{contact.hours}</li>}
              </ul>
            )}

            <div className="mt-6">
              <SocialLinks links={social} variant="dark" />
            </div>

            <div className="mt-6">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white/90">
                Stay Updated
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/60">
                Trip ideas and offers in your inbox.
              </p>
              <div className="mt-3">
                <NewsletterForm variant="dark" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white/90">
              Top Destinations
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {destinationLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-2 text-sm text-white/65 transition-colors hover:text-brand-gold-light"
                  >
                    <span className="text-brand-gold">&#9679;</span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white/90">
              {popularTours.title}
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {popularTours.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-2 text-sm text-white/65 transition-colors hover:text-brand-gold-light"
                  >
                    <span className="text-brand-gold">&#9679;</span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white/90">
              We Accept
            </h3>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {paymentMethods.map((method) => (
                <span
                  key={method.name}
                  style={{ backgroundColor: `${method.bg}` }}
                  className="flex h-9 items-center justify-center rounded-md text-[11px] font-bold text-white shadow-sm"
                >
                  {method.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-3 py-5 text-xs text-white/55 sm:flex-row">
          <p>
            &copy; {year} {contact.name} Pvt. Ltd. All Rights Reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/sitemap" className="hover:text-brand-gold-light">
              Sitemap
            </Link>
            <Link href="/careers" className="hover:text-brand-gold-light">
              Careers
            </Link>
            <Link href="/cancellation" className="hover:text-brand-gold-light">
              Cancellation policy
            </Link>
          </div>
        </Container>
      </div>
    </footer>
  );
}
