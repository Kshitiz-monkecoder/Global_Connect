import Link from "next/link";
import { navLinks } from "@/data/site";
import Button from "@/components/ui/Button";
import AccountMenu from "@/components/navigation/AccountMenu";
import CurrencySwitcher from "@/components/navigation/CurrencySwitcher";
import MobileMenu from "@/components/navigation/MobileMenu";
import NavLinks from "@/components/navigation/NavLinks";
import LanguageSwitcher from "@/components/navigation/LanguageSwitcher";
import { getIcon } from "@/lib/icons";
import { localizedPath } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { getSiteSettings } from "@/server/queries/site-settings";

const Phone = getIcon("Phone");
const ArrowRight = getIcon("ArrowRight");

export default async function Navbar() {
  const [settings, { locale, t }] = await Promise.all([
    getSiteSettings(),
    getI18n(),
  ]);
  const phone = settings.contact.phone;
  const phoneHref = phone.replace(/[^0-9+]/g, "");
  const labelByHref: Record<string, string> = {
    "/": t.nav.home,
    "/destinations": t.nav.destinations,
    "/tours": t.nav.tours,
    "/activities": t.nav.activities,
    "/experiences": t.nav.experiences,
    "/about": t.nav.about,
    "/contact": t.nav.contact,
  };
  const translatedLinks = navLinks.map((link) => ({
    ...link,
    href: localizedPath(locale, link.href),
    label: labelByHref[link.href] ?? link.label,
  }));

  return (
    <div className="flex items-center justify-between gap-3 py-6">
      <Link href="/" className="flex shrink-0 items-center gap-2">
        <svg
          width="34"
          height="30"
          viewBox="0 0 34 30"
          fill="none"
          className="shrink-0"
          aria-hidden="true"
        >
          <path
            d="M17 0L34 30H24.5L17 16.5L9.5 30H0L17 0Z"
            fill="currentColor"
            className="text-white"
          />
          <path d="M17 9L26 26H21L17 18.5L13 26H8L17 9Z" fill="var(--color-brand-gold)" />
        </svg>
        <span className="flex flex-col leading-none">
          <span className="whitespace-nowrap font-sans text-base font-bold tracking-wide text-white 2xl:text-lg">
            MGR GLOBAL CONNECT
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/70">
            Explore Beyond Limits
          </span>
        </span>
      </Link>

      <NavLinks links={translatedLinks} />

      <div className="hidden shrink-0 items-center gap-2.5 xl:flex 2xl:gap-4">
        {phone && (
          <div className="group relative hidden 2xl:block">
            <a
              href={`tel:${phoneHref}`}
              aria-label={`Call us on ${phone}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-gold/70 text-brand-gold-light transition-colors hover:bg-white/10"
            >
              <Phone size={15} />
            </a>
            <span
              role="tooltip"
              className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-ink opacity-0 shadow-lg ring-1 ring-black/5 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
            >
              {phone}
            </span>
          </div>
        )}
        {settings.currency.showSwitcher && <CurrencySwitcher />}
        <LanguageSwitcher />
        <AccountMenu />
        <Button href="/plan-your-trip" variant="gold" size="sm" icon={<ArrowRight size={15} />}>
          {t.nav.planTrip}
        </Button>
      </div>

      <MobileMenu
        links={translatedLinks}
        phone={phone}
        showSwitcher={settings.currency.showSwitcher}
      />
    </div>
  );
}
