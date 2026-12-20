"use client";

import Image from "next/image";
import Link from "next/link";
import Container from "@/components/layout/Container";
import { tourImages } from "@/data/tourImages";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");

export default function ExperiencesHero() {
  return (
    <section className="relative overflow-hidden">
      <Image
        src={tourImages.santoriniCliff}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#08111f]/90 via-[#08111f]/70 to-[#08111f]/45" />

      <Container className="relative py-10 sm:py-12">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-medium text-white/80"
        >
          <Link href="/" className="transition-colors hover:text-white">
            Home
          </Link>
          <ChevronRight size={13} />
          <span className="text-white">Experiences</span>
        </nav>

        <h1 className="mt-4 font-display text-4xl font-extrabold text-white sm:text-5xl">
          Experiences
        </h1>
        <p className="mt-3 text-base text-white/85">
          Handpicked experiences across India and Japan
        </p>
      </Container>
    </section>
  );
}
