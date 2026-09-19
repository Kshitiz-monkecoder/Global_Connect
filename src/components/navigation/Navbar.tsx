import Link from "next/link";
import { navLinks } from "@/data/site";
import Button from "@/components/ui/Button";
import MobileMenu from "@/components/navigation/MobileMenu";
import NavLinks from "@/components/navigation/NavLinks";
import { getIcon } from "@/lib/icons";

const Phone = getIcon("Phone");
const ArrowRight = getIcon("ArrowRight");

export default function Navbar() {
  return (
    <div className="flex items-center justify-between py-6">
      <Link href="/" className="flex items-center gap-2.5">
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
          <span className="whitespace-nowrap font-sans text-xl font-bold tracking-wide text-white">
            GLOBAL CONNECT
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/70">
            Explore Beyond Limits
          </span>
        </span>
      </Link>

      <NavLinks links={navLinks} />

      <div className="hidden lg:flex items-center gap-5">
        <a
          href="tel:+1234567890"
          className="flex items-center gap-2.5 text-sm font-medium text-white/90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-gold/70 text-brand-gold-light">
            <Phone size={15} />
          </span>
          +1 234 567 890
        </a>
        <Button href="/plan-your-trip" variant="gold" size="sm" icon={<ArrowRight size={15} />}>
          Plan Your Trip
        </Button>
      </div>

      <MobileMenu links={navLinks} />
    </div>
  );
}
