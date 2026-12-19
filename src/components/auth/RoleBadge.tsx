import type { AppRole } from "@/types/auth";

const styles: Record<AppRole, string> = {
  admin: "bg-brand-gold/15 text-brand-gold-dark ring-brand-gold/40",
  user: "bg-black/5 text-body ring-black/10",
};

const labels: Record<AppRole, string> = {
  admin: "Admin",
  user: "Client",
};

export default function RoleBadge({ role }: { role: AppRole }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ring-1 ${styles[role]}`}
    >
      {labels[role]}
    </span>
  );
}
