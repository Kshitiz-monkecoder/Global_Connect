import type { NextConfig } from "next";

function supabaseStoragePattern() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return null;

  try {
    const parsed = new URL(url);
    return {
      protocol: parsed.protocol === "http:" ? ("http" as const) : ("https" as const),
      hostname: parsed.hostname,
      pathname: "/storage/v1/object/public/**",
    };
  } catch {
    return null;
  }
}

const storagePattern = supabaseStoragePattern();

const nextConfig: NextConfig = {
  images: {
    // Serve one optimized format and keep optimized variants warm: catalog
    // photography changes rarely, so the 4h default causes needless
    // re-encoding (and slow first paints) on busy-to-idle traffic patterns.
    formats: ["image/webp"],
    minimumCacheTTL: 604800,
    // Local placeholder destination images are SVGs; allow them to be
    // served/optimized safely. Swap in real photos (jpg/png) any time —
    // this config is not required for raster images.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Profile avatars come from the OAuth provider (Google).
    // Supabase Storage uploads are served from the project's hostname.
    remotePatterns: [
      { protocol: "https", hostname: "*.googleusercontent.com" },
      ...(storagePattern ? [storagePattern] : []),
    ],
  },
};

export default nextConfig;
