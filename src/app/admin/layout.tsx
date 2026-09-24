import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Admin Dashboard | Global Connect",
  robots: { index: false, follow: false },
};

// Auth-gated area: always render per request, never prerender.
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured() || !isDatabaseConfigured()) redirect("/login");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await getPrisma().profile.findUnique({
    where: { id: user.id },
    select: { fullName: true, avatarUrl: true, role: true },
  });

  // Only admins may enter — everyone else goes back to the site.
  if (profile?.role !== "admin") redirect("/");

  const meta = user.user_metadata ?? {};

  return (
    <AdminShell
      user={{
        fullName: profile?.fullName ?? meta.full_name ?? meta.name ?? user.email ?? "Admin",
        email: user.email ?? "",
        avatarUrl: profile?.avatarUrl ?? meta.avatar_url ?? null,
        role: "admin",
      }}
    >
      {children}
    </AdminShell>
  );
}
