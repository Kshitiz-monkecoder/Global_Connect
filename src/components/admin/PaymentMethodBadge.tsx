import { getIcon } from "@/lib/icons";
import type { PaymentMethod } from "@/types/admin";

const styles: Record<PaymentMethod, string> = {
  UPI: "bg-violet-50 text-violet-700 ring-violet-200",
  Cards: "bg-blue-50 text-blue-700 ring-blue-200",
  "Net Banking": "bg-teal-50 text-teal-700 ring-teal-200",
  Wallet: "bg-amber-50 text-amber-700 ring-amber-200",
};

const icons: Record<PaymentMethod, string> = {
  UPI: "Smartphone",
  Cards: "CreditCard",
  "Net Banking": "Building2",
  Wallet: "Wallet",
};

export default function PaymentMethodBadge({ method }: { method: PaymentMethod }) {
  const Icon = getIcon(icons[method]);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${styles[method]}`}
    >
      <Icon size={13} />
      {method}
    </span>
  );
}
