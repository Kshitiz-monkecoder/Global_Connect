import { NextResponse } from "next/server";
import { DISPLAY_CURRENCY_COOKIE } from "@/config/currency";
import { createClient } from "@/lib/supabase/server";
import { getAccountState } from "@/lib/auth/guards";
import { getPublicOrigin } from "@/lib/auth/origin";
import { resolvePostLoginDestination } from "@/lib/auth/safeNext";

/** OAuth / email-confirmation redirect target. Exchanges the one-time code
 * for a session cookie, then forwards the user on. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next");
  const base = getPublicOrigin(request);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const state = await getAccountState();
      if (state.disabled) {
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/login?error=disabled", base));
      }

      const destination = resolvePostLoginDestination(
        state.user?.role ?? "user",
        rawNext
      );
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

  return NextResponse.redirect(new URL("/login?error=auth", base));
}
