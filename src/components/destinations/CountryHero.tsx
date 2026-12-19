import Image from "next/image";
import Link from "next/link";
import Container from "@/components/layout/Container";
import type { CountryBase } from "@/types/catalog";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");

export default function CountryHero({ country }: { country: CountryBase }) {
  return (
    <section className="relative overflow-hidden">
      <Image
        src={country.heroImage}
        alt={country.name}
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#08111f]/90 via-[#08111f]/70 to-[#08111f]/45" />

      <Container className="relative py-10 sm:py-12">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-sm text-white/75"
        >
          <Link href="/" className="transition-colors hover:text-white">
            Home
          </Link>
          <ChevronRight size={14} />
          <Link href="/destinations" className="transition-colors hover:text-white">
            Destinations
          </Link>
          <ChevronRight size={14} />
          <span className="font-medium text-white">{country.name}</span>
        </nav>

        <h1 className="mt-5 font-display text-4xl font-extrabold text-white sm:text-5xl">
          {country.name}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-white/85">
          {country.tagline}
        </p>
      </Container>
    </section>
  );
}
