import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Local placeholder destination images are SVGs; allow them to be
    // served/optimized safely. Swap in real photos (jpg/png) any time —
    // this config is not required for raster images.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
