type ChipTone = "success" | "warning" | "danger" | "info" | "neutral" | "gold";

const statusTones: Record<string, ChipTone> = {
  pending: "warning",
  partial: "warning",
  new: "info",
  in_progress: "info",
  confirmed: "success",
  completed: "success",
  resolved: "success",
  paid: "success",
  approved: "success",
  published: "success",
  active: "success",
  open: "success",
  cancelled: "danger",
  failed: "danger",
  hidden: "danger",
  refunded: "neutral",
  unpaid: "neutral",
  draft: "neutral",
  archived: "neutral",
  closed: "neutral",
  inactive: "neutral",
  admin: "gold",
  user: "neutral",
  client: "neutral",
};

const toneClasses: Record<ChipTone, { chip: string; dot: string }> = {
  success: {
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  warning: {
    chip: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  danger: {
    chip: "bg-red-50 text-red-700 ring-red-200",
    dot: "bg-red-500",
  },
  info: {
    chip: "bg-blue-50 text-blue-700 ring-blue-200",
    dot: "bg-blue-500",
  },
  neutral: {
    chip: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
  },
  gold: {
    chip: "bg-brand-gold/15 text-brand-gold-dark ring-brand-gold/40",
    dot: "bg-brand-gold",
  },
};

const knownLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  unpaid: "Unpaid",
  partial: "Partial",
  paid: "Paid",
  refunded: "Refunded",
  draft: "Draft",
  published: "Published",
  archived: "Archived",
  open: "Open",
  closed: "Closed",
  new: "New",
  in_progress: "In progress",
  resolved: "Resolved",
  approved: "Approved",
  hidden: "Hidden",
  active: "Active",
  inactive: "Inactive",
  admin: "Admin",
  user: "Client",
  client: "Client",
};

function normalizeStatus(status: string): string {
  return status.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function defaultLabel(status: string): string {
  const key = normalizeStatus(status);
  if (knownLabels[key]) return knownLabels[key];
  return status
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export interface StatusChipProps {
  status: string;
  label?: string;
  tone?: ChipTone;
  showDot?: boolean;
  className?: string;
}

/** Single status chip for bookings, payments, trips, enquiries, reviews and users. */
export default function StatusChip({
  status,
  label,
  tone,
  showDot = true,
  className = "",
}: StatusChipProps) {
  const key = normalizeStatus(status);
  const resolvedTone = tone ?? statusTones[key] ?? "neutral";
  const classes = toneClasses[resolvedTone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${classes.chip} ${className}`.trim()}
    >
      {showDot && (
        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${classes.dot}`} />
      )}
      {label ?? defaultLabel(status)}
    </span>
  );
}
