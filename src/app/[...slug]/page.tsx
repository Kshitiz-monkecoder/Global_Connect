import type { Metadata } from "next";
import { notFound } from "next/navigation";
import UnderConstruction from "@/components/sections/UnderConstruction";
import { underConstructionPages } from "@/data/site";

/**
 * Catches the routes that are linked from the site's navigation and footer but
 * have no page of their own yet. Anything not listed here is a genuine miss,
 * so it falls through to the 404 screen.
 */
export function generateStaticParams() {
  return Object.keys(underConstructionPages).map((path) => ({
    slug: path.replace(/^\//, "").split("/"),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = underConstructionPages[`/${slug.join("/")}`];
  if (!page) return { title: "Page not found | Global Connect" };
  return { title: `${page.title} | Global Connect` };
}

export default async function UnderConstructionRoute({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const page = underConstructionPages[`/${slug.join("/")}`];

  if (!page) notFound();

  return <UnderConstruction title={page.title} joke={page.joke} />;
}
