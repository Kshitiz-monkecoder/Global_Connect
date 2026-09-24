import type { TransferType } from "@/types/admin";

const styles: Record<TransferType, string> = {
  "Airport Transfer": "bg-blue-50 text-blue-700 ring-blue-200",
  "Hotel Transfer": "bg-violet-50 text-violet-700 ring-violet-200",
  "Local Transfer": "bg-teal-50 text-teal-700 ring-teal-200",
};

export default function TransferTypeBadge({ type }: { type: TransferType }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ${styles[type]}`}
    >
      {type}
    </span>
  );
}
