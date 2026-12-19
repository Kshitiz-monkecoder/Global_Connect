import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AppRole, Profile } from "@/types/auth";
import { getPrisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isDatabaseConfigured } from "@/lib/env";
import { fail, ok, type ActionResult } from "@/lib/action";

export interface CurrentUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  role: AppRole;
  profile: Profile | null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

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
        provider: true,
        role: true,
      },
    });

    if (row) {
      profile = {
        id: row.id,
        email: row.email,
        full_name: row.fullName,
        avatar_url: row.avatarUrl,
        provider: row.provider,
        role: row.role === "admin" ? "admin" : "user",
      };
    }
  }

  return {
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
  const user = await getCurrentUser();
  if (!user) {
    const target = nextPath ?? (await currentPath());
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }
  return user;
}

export async function requireAdmin(nextPath?: string): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  if (user.role !== "admin") {
    redirect("/");
  }
  return user;
}

export async function assertUser(): Promise<ActionResult<CurrentUser>> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in to do that.");
  return ok(user);
}

export async function assertAdmin(): Promise<ActionResult<CurrentUser>> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in to do that.");
  if (user.role !== "admin") {
    return fail("You don't have permission to do that.");
  }
  return ok(user);
}
