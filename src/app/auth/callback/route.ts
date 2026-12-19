import { NextResponse } from "next/server";
import { DISPLAY_CURRENCY_COOKIE } from "@/config/currency";
import { createClient } from "@/lib/supabase/server";
import { getAccountState } from "@/lib/auth/guards";
import { resolvePostLoginDestination } from "@/lib/auth/safeNext";
import { getPublicEnv } from "@/lib/env";

function trustedRedirectOrigin(request: Request, origin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (!forwardedHost) return origin;

  const { siteUrl } = getPublicEnv();
  if (!siteUrl) return origin;

  try {
    const allowed = new URL(siteUrl);
    if (
      forwardedHost === allowed.host ||
      forwardedHost === allowed.hostname
    ) {
      return allowed.origin;
    }
  } catch {
    // Invalid NEXT_PUBLIC_SITE_URL falls back to the request origin.
  }

  return origin;
}

/** OAuth / email-confirmation redirect target. Exchanges the one-time code
 * for a session cookie, then forwards the user on. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const state = await getAccountState();
      if (state.disabled) {
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/login?error=disabled`);
      }

      const destination = resolvePostLoginDestination(
        state.user?.role ?? "user",
        rawNext
      );
      const base = trustedRedirectOrigin(request, origin);
      const response = NextResponse.redirect(new URL(destination, base));
      const preferredCurrency =
        state.user?.profile?.preferred_currency ?? null;
      if (preferredCurrency) {
        response.cookies.set(DISPLAY_CURRENCY_COOKIE, preferredCurrency, {
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
          sameSite: "lax",
        });
      }
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
