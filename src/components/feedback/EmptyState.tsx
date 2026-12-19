import { getIcon } from "@/lib/icons";

export default function EmptyState({
  icon = "Search",
  title,
  body,
  action,
  className = "",
}: {
  icon?: string;
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const Icon = getIcon(icon);

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-cream/60 px-6 py-12 text-center ${className}`}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand-dark shadow-sm ring-1 ring-line">
        <Icon size={22} aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-base font-bold text-ink">
        {title}
      </h3>
      {body && <p className="mt-1.5 max-w-md text-sm text-body">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
