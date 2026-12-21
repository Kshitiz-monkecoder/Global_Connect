import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { getPublicOrigin } from "@/lib/auth/origin";
import {
  LOCALE_COOKIE,
  localizedPath,
  parseLocalePath,
} from "@/lib/i18n/config";

const KNOWN_COUNTRY_SLUGS = new Set(["india", "japan"]);

/** Supabase SSR session cookie, optionally chunked (`.0`, `.1`, ...). */
const AUTH_COOKIE_PATTERN = /^sb-.*-auth-token(?:\.\d+)?$/;

function hasAuthSessionCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.value.length > 0 && AUTH_COOKIE_PATTERN.test(cookie.name)
    );
}

function isProtectedPath(pathname: string): boolean {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (pathname === "/account" || pathname.startsWith("/account/")) return true;
  if (pathname === "/bookings" || pathname.startsWith("/bookings/")) {
    return true;
  }
  return pathname.endsWith("/book") || pathname.endsWith("/book/");
}

/**
 * Next.js 16 renamed the `middleware` convention to `proxy`. This refreshes
 * the Supabase auth session on every request and gates private routes.
 * Role authorization still lives in the server guards next to the data.
 */
export async function proxy(request: NextRequest) {
  const { url, key } = getSupabaseConfig();
  const currentPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const parsedLocale = parseLocalePath(request.nextUrl.pathname);
  const locale = parsedLocale.locale;
  const internalPathname = parsedLocale.pathname;

  // If Supabase falls back to the Site URL root with an auth code, finish the
  // PKCE exchange through our callback route instead of leaving `?code=` on
  // the landing page.
  if (
    internalPathname === "/" &&
    request.nextUrl.searchParams.has("code") &&
    !request.nextUrl.searchParams.has("error")
  ) {
    const callbackUrl = new URL(
      localizedPath(locale, "/auth/callback"),
      getPublicOrigin(request)
    );
    callbackUrl.search = request.nextUrl.search;
    return NextResponse.redirect(callbackUrl);
  }

  // Only the two supported destination slugs are routable. Whether a country
  // is active (and whether a trip is published) is enforced by the pages
  // themselves, so the proxy avoids an extra database round trip here.
  const destinationMatch = internalPathname.match(
    /^\/destinations\/([^/]+)\/?$/
  );
  if (destinationMatch) {
    let slug = destinationMatch[1];
    try {
      slug = decodeURIComponent(slug);
    } catch {
      // keep the raw slug
    }
    if (!KNOWN_COUNTRY_SLUGS.has(slug)) {
      return NextResponse.rewrite(new URL("/_not-found", request.url), {
        status: 404,
      });
    }
  }

  const next = () => {
    const headers = new Headers(request.headers);
    headers.set("x-pathname", currentPath);
    headers.set("x-locale", locale);
    const response = parsedLocale.hasLocalePrefix
      ? NextResponse.rewrite(
          Object.assign(request.nextUrl.clone(), { pathname: internalPathname }),
          { request: { headers } }
        )
      : NextResponse.next({ request: { headers } });
    if (parsedLocale.hasLocalePrefix) {
      response.cookies.set(LOCALE_COOKIE, locale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
    return response;
  };

  // Keep the app usable (signed-out) when Supabase isn't configured yet.
  if (!url || !key) {
    return next();
  }

  const loginRedirect = () => {
    const loginUrl = new URL(
      localizedPath(locale, "/login"),
      getPublicOrigin(request)
    );
    loginUrl.searchParams.set("next", currentPath);
    return NextResponse.redirect(loginUrl);
  };

  // Without a session cookie the visitor is anonymous. Skip the auth round
  // trip (and client construction) — still gate protected routes.
  if (!hasAuthSessionCookie(request)) {
    return isProtectedPath(internalPathname) ? loginRedirect() : next();
  }

  let response = next();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = next();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(internalPathname)) {
    const redirectResponse = loginRedirect();
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
