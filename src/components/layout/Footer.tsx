import Link from "next/link";
import Container from "@/components/layout/Container";
import SocialLinks from "@/components/ui/SocialLinks";
import NewsletterForm from "@/components/newsletter/NewsletterForm";
import { footerColumns, paymentMethods } from "@/data/site";
import { getDisplayCurrency } from "@/lib/currency";
import { getActiveCountries, getTopTrips } from "@/server/queries/catalog";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/server/queries/site-settings";

export default async function Footer() {
  const currency = await getDisplayCurrency();
  const popularTours = footerColumns[1];
  const [countries, topTrips, settings, { t }] = await Promise.all([
    getActiveCountries(currency),
    getTopTrips(3, currency),
    getSiteSettings(),
    getI18n(),
  ]);
  const year = new Date().getFullYear();
  const { contact, social } = settings;
  const translateLink = (label: string) =>
    t.footer.links[label as keyof typeof t.footer.links] ?? label;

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
              {contact.name} {t.footer.blurb}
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
                {t.footer.stayUpdated}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/60">
                {t.footer.newsletterBlurb}
              </p>
              <div className="mt-3">
                <NewsletterForm variant="dark" />
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white/90">
              {t.footer.topDestinations}
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {destinationLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-2 text-sm text-white/65 transition-colors hover:text-brand-gold-light"
                  >
                    <span className="text-brand-gold">&#9679;</span>
                    {translateLink(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white/90">
              {t.footer.links[popularTours.title as keyof typeof t.footer.links] ?? popularTours.title}
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {popularTours.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-2 text-sm text-white/65 transition-colors hover:text-brand-gold-light"
                  >
                    <span className="text-brand-gold">&#9679;</span>
                    {translateLink(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white/90">
              {t.footer.weAccept}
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
            &copy; {year} {contact.name} Pvt. Ltd. {t.footer.allRights}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/contact" className="hover:text-brand-gold-light">
              {t.footer.contact}
            </Link>
            <Link href="/cancellation" className="hover:text-brand-gold-light">
              {t.footer.cancellation}
            </Link>
          </div>
        </Container>
      </div>
    </footer>
  );
}
