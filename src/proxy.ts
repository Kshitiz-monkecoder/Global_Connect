import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";

/**
 * Next.js 16 renamed the `middleware` convention to `proxy`. This refreshes
 * the Supabase auth session on every request so Server Components always see
 * an up-to-date user. It only performs the optimistic cookie refresh — real
 * authorization checks belong next to the data they protect.
 */
export async function proxy(request: NextRequest) {
  const { url, key } = getSupabaseConfig();
  const currentPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;

  const next = () => {
    const headers = new Headers(request.headers);
    headers.set("x-pathname", currentPath);
    return NextResponse.next({ request: { headers } });
  };

  // Keep the app usable (signed-out) when Supabase isn't configured yet.
  if (!url || !key) {
    return next();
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

  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
