import type { PlatformRole } from "@/types/admin";

const styles: Record<PlatformRole, string> = {
  Customer: "bg-blue-50 text-blue-700 ring-blue-200",
  Agent: "bg-violet-50 text-violet-700 ring-violet-200",
  Manager: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export default function UserRoleBadge({ role }: { role: PlatformRole }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ${styles[role]}`}
    >
      {role}
    </span>
  );
}
