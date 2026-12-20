import { afterEach, describe, expect, it } from "vitest";
import { getPublicOrigin } from "../auth/origin";

function makeRequest(url: string, headers: Record<string, string> = {}) {
  return new Request(url, { headers });
}

describe("getPublicOrigin", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
  });

  it("prefers a configured production site URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://globalconnect.example/";
    const origin = getPublicOrigin(
      makeRequest("http://localhost:3000/auth/callback")
    );
    expect(origin).toBe("https://globalconnect.example");
  });

  it("uses forwarded host when the configured URL is a loopback address", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    const origin = getPublicOrigin(
      makeRequest("http://localhost:3000/auth/callback", {
        "x-forwarded-host": "global-connect.vercel.app",
        "x-forwarded-proto": "https",
      })
    );
    expect(origin).toBe("https://global-connect.vercel.app");
  });

  it("uses the matching loopback host in local development", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    const origin = getPublicOrigin(
      makeRequest("http://localhost:3000/auth/callback", {
        host: "localhost:3000",
      })
    );
    expect(origin).toBe("http://localhost:3000");
  });
});
