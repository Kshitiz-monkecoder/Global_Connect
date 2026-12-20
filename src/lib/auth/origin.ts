import { getPublicEnv } from "@/lib/env";

function firstHeader(value: string | null): string | null {
  const first = value?.split(",")[0]?.trim();
  return first ? first : null;
}

const HOST_PATTERN = /^[a-z0-9.-]+(?::\d+)?$/i;
const LOOPBACK_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

/**
 * Resolves the public origin for auth redirects on hosted deployments.
 *
 * Priority:
 * 1. A non-localhost NEXT_PUBLIC_SITE_URL (correct production config).
 * 2. The public forwarded/host header (handles proxies where request.url is
 *    an internal localhost origin).
 * 3. NEXT_PUBLIC_SITE_URL when it matches the request host (local dev).
 * 4. The request URL origin.
 */
export function getPublicOrigin(request: Request): string {
  const requestUrl = new URL(request.url);
  const headers = request.headers;
  const forwardedHost = firstHeader(headers.get("x-forwarded-host"));
  const host = forwardedHost ?? firstHeader(headers.get("host"));
  const proto =
    firstHeader(headers.get("x-forwarded-proto")) ??
    requestUrl.protocol.replace(/:$/, "");
  const headerOrigin =
    host && HOST_PATTERN.test(host) ? `${proto}://${host}` : null;

  const { siteUrl } = getPublicEnv();
  if (siteUrl) {
    try {
      const configured = new URL(siteUrl);
      const isLoopback =
        configured.hostname === "localhost" ||
        configured.hostname === "127.0.0.1";
      if (!isLoopback) return configured.origin;
      if (headerOrigin && host && configured.host === host) {
        return configured.origin;
      }
    } catch {
      // Ignore invalid NEXT_PUBLIC_SITE_URL and use headers/request origin.
    }
  }

  if (headerOrigin) return headerOrigin;
  if (!LOOPBACK_ORIGIN.test(requestUrl.origin)) return requestUrl.origin;
  return requestUrl.origin;
}
