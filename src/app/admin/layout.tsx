import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import SetupRequired from "@/components/feedback/SetupRequired";
import { getMissingEnv } from "@/lib/env";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminShellCounts } from "@/server/queries/admin";

export const metadata: Metadata = {
  title: "Admin Dashboard | MGR Global Connect",
  robots: { index: false, follow: false },
};

// Auth-gated area: always render per request, never prerender.
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const missing = getMissingEnv();
  if (missing.length > 0) return <SetupRequired missing={missing} />;

  const user = await requireAdmin();
  const counts = await getAdminShellCounts();

  return (
    <AdminShell
      user={{
        fullName: user.fullName ?? user.email ?? "Admin",
        email: user.email ?? "",
        avatarUrl: user.avatarUrl,
        role: user.role,
      }}
      counts={counts}
    >
      {children}
    </AdminShell>
  );
}
