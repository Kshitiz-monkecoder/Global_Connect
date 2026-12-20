import type { MetadataRoute } from "next";

export const dynamic = "force-static";

function siteBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}

export default function robots(): MetadataRoute.Robots {
  const base = siteBase();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/bookings", "/api"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
