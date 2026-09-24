import type { HotelType } from "@/types/admin";

const styles: Record<HotelType, string> = {
  Luxury: "bg-violet-50 text-violet-700 ring-violet-200",
  Premium: "bg-blue-50 text-blue-700 ring-blue-200",
  "Mid-range": "bg-teal-50 text-teal-700 ring-teal-200",
  Budget: "bg-amber-50 text-amber-700 ring-amber-200",
};

export default function HotelTypeBadge({ type }: { type: HotelType }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ${styles[type]}`}
    >
      {type}
    </span>
  );
}
