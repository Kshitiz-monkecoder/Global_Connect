import type { Currency } from "@/config/currency";
import { formatMoney } from "@/lib/format";

export default function Price({
  amount,
  currency,
  className = "",
}: {
  amount: number;
  currency: Currency;
  className?: string;
}) {
  return <span className={className}>{formatMoney(amount, currency)}</span>;
}
