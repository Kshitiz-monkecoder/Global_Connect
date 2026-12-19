import { getIcon } from "@/lib/icons";

const TriangleAlert = getIcon("TriangleAlert");

export default function FormError({
  message,
  className = "",
}: {
  message?: string | null;
  className?: string;
}) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600 ${className}`}
    >
      <TriangleAlert
        size={16}
        className="mt-0.5 shrink-0"
        aria-hidden="true"
      />
      <p className="min-w-0 flex-1">{message}</p>
    </div>
  );
}
