import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AppRole, Profile } from "@/types/auth";
import { getPrisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isDatabaseConfigured } from "@/lib/env";
import { fail, ok, type ActionResult } from "@/lib/action";
import { messages } from "@/lib/messages";

export interface CurrentUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  role: AppRole;
  profile: Profile | null;
}

export interface AccountState {
  user: CurrentUser | null;
  disabled: boolean;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Supabase SSR stores the session in `sb-<project-ref>-auth-token`,
 * optionally chunked with a `.0`, `.1`, ... suffix. */
const AUTH_COOKIE_PATTERN = /^sb-.*-auth-token(?:\.\d+)?$/;

async function hasAuthSessionCookie(): Promise<boolean> {
  const store = await cookies();
  return store
    .getAll()
    .some(
      (cookie) =>
        cookie.value.length > 0 && AUTH_COOKIE_PATTERN.test(cookie.name)
    );
}

async function loadAccountState(): Promise<AccountState> {
  if (!isSupabaseConfigured()) return { user: null, disabled: false };

  // No session cookie means anonymous — skip constructing a Supabase client
  // and the auth round trip entirely.
  if (!(await hasAuthSessionCookie())) {
    return { user: null, disabled: false };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, disabled: false };

  const meta = user.user_metadata ?? {};

  let profile: Profile | null = null;
  if (isDatabaseConfigured()) {
    const row = await getPrisma().profile.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        phone: true,
        provider: true,
        role: true,
        isActive: true,
        preferredCurrency: true,
      },
    });

    if (row) {
      profile = {
        id: row.id,
        email: row.email,
        full_name: row.fullName,
        avatar_url: row.avatarUrl,
        phone: row.phone,
        provider: row.provider,
        role: row.role === "admin" ? "admin" : "user",
        is_active: row.isActive,
        preferred_currency: row.preferredCurrency,
      };
    }
  }

  const currentUser: CurrentUser = {
    id: user.id,
    email: user.email ?? null,
    fullName:
      profile?.full_name ??
      asString(meta.full_name) ??
      asString(meta.name) ??
      asString(meta.display_name),
    avatarUrl: profile?.avatar_url ?? asString(meta.avatar_url) ?? null,
    role: profile?.role ?? "user",
    profile,
  };

  if (profile && profile.is_active === false) {
    return { user: null, disabled: true };
  }

  return { user: currentUser, disabled: false };
}

/** Memoized per request so layout/page/actions reuse a single auth lookup. */
export const getAccountState = cache(loadAccountState);

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const state = await getAccountState();
  return state.user;
}

async function currentPath(): Promise<string> {
  const headerStore = await headers();
  const candidate =
    headerStore.get("x-pathname") ??
    headerStore.get("x-invoke-path") ??
    headerStore.get("next-url") ??
    "/";
  return candidate.startsWith("/") ? candidate : "/";
}

export async function requireUser(nextPath?: string): Promise<CurrentUser> {
  const state = await getAccountState();
  if (!state.user) {
    const target = nextPath ?? (await currentPath());
    const params = new URLSearchParams();
    if (state.disabled) params.set("error", "disabled");
    if (target && target !== "/") params.set("next", target);
    const query = params.toString();
    redirect(query ? `/login?${query}` : "/login");
  }
  return state.user;
}

export async function requireAdmin(nextPath?: string): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  if (user.role !== "admin") {
    redirect("/");
  }
  return user;
}

export async function assertUser(): Promise<ActionResult<CurrentUser>> {
  const state = await getAccountState();
  if (!state.user) {
    return fail(
      state.disabled
        ? messages.auth.accountDisabled()
        : messages.common.authRequired()
    );
  }
  return ok(state.user);
}

export async function assertAdmin(): Promise<ActionResult<CurrentUser>> {
  const state = await getAccountState();
  if (!state.user) {
    return fail(
      state.disabled
        ? messages.auth.accountDisabled()
        : messages.common.authRequired()
    );
  }
  if (state.user.role !== "admin") {
    return fail(messages.common.adminRequired());
  }
  return ok(state.user);
}
