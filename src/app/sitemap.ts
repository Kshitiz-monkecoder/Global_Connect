import type { MetadataRoute } from "next";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function siteBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteBase();
  const now = new Date();
  const staticPaths = [
    "/",
    "/destinations",
    "/tours",
    "/activities",
    "/plan-your-trip",
    "/contact",
    "/about",
    "/faq",
    "/terms",
    "/privacy",
    "/cancellation",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    lastModified: now,
    changeFrequency: path === "/" || path === "/tours" ? "daily" : "weekly",
    priority: path === "/" ? 1 : path === "/tours" ? 0.9 : 0.6,
  }));

  if (!isDatabaseConfigured()) return entries;

  try {
    const prisma = getPrisma();
    const [trips, countries] = await Promise.all([
      prisma.trip.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
      prisma.country.findMany({
        where: { isActive: true },
        select: { slug: true },
      }),
    ]);

    for (const trip of trips) {
      entries.push({
        url: `${base}/tours/${trip.slug}`,
        lastModified: trip.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
    for (const country of countries) {
      entries.push({
        url: `${base}/destinations/${country.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch {
    return entries;
  }

  const japanese = entries.map((entry) => {
    const url = entry.url;
    const path = url.startsWith(base) ? url.slice(base.length) || "/" : "/";
    if (path.startsWith("/ja")) return entry;
    const jaUrl = `${base}${path === "/" ? "/ja" : `/ja${path}`}`;
    return {
      ...entry,
      url: jaUrl,
      alternates: {
        languages: {
          en: url,
          ja: jaUrl,
        },
      },
    };
  });
  return [
    ...entries.map((entry) => ({
      ...entry,
      alternates: {
        languages: {
          en: entry.url,
          ja: entry.url.startsWith(base)
            ? `${base}${entry.url.slice(base.length) === "" ? "/ja" : `/ja${entry.url.slice(base.length)}`}`
            : entry.url,
        },
      },
    })),
    ...japanese,
  ];
}
