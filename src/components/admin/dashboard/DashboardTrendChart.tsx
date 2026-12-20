import type { Currency } from "@/config/currency";

const WIDTH = 720;
const HEIGHT = 300;
const PAD = { top: 16, right: 64, bottom: 36, left: 48 };

function compact(value: number): string {
  if (value >= 10_000_000) return `${(value / 10_000_000).toFixed(1)}Cr`;
  if (value >= 100_000) return `${(value / 100_000).toFixed(1)}L`;
  if (value >= 1000) {
    const thousands = value / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
  }
  return `${Math.round(value)}`;
}

export default function DashboardTrendChart({
  labels,
  bookings,
  revenue,
  currency,
}: {
  labels: string[];
  bookings: number[];
  revenue: number[];
  currency: Currency;
}) {
  const count = Math.max(labels.length, 1);
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const stepX = count > 1 ? innerW / (count - 1) : 0;
  const maxBookings = Math.max(1, ...bookings);
  const maxRevenue = Math.max(1, ...revenue);
  const x = (index: number) => PAD.left + (count > 1 ? stepX * index : innerW / 2);
  const yBookings = (value: number) => PAD.top + innerH * (1 - value / maxBookings);
  const yRevenue = (value: number) => PAD.top + innerH * (1 - value / maxRevenue);

  const bookingPoints = bookings
    .map((value, index) => `${x(index)},${yBookings(value)}`)
    .join(" ");
  const revenuePoints = revenue
    .map((value, index) => `${x(index)},${yRevenue(value)}`)
    .join(" ");
  const baseline = PAD.top + innerH;
  const bookingArea =
    bookings.length > 0
      ? `${PAD.left},${baseline} ${bookingPoints} ${
          count > 1 ? PAD.left + innerW : PAD.left
        },${baseline}`
      : "";
  const revenueArea =
    revenue.length > 0
      ? `${PAD.left},${baseline} ${revenuePoints} ${
          count > 1 ? PAD.left + innerW : PAD.left
        },${baseline}`
      : "";
  const ratios = [0, 0.25, 0.5, 0.75, 1];
  const labelStep = Math.max(1, Math.ceil(count / 8));
  const symbol = currency === "INR" ? "₹" : "¥";

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-[300px] w-full"
      role="img"
      aria-label="Bookings and revenue over time"
    >
      {ratios.map((ratio, index) => {
        const y = PAD.top + innerH * ratio;
        return (
          <line
            key={`grid-${ratio}`}
            x1={PAD.left}
            x2={PAD.left + innerW}
            y1={y}
            y2={y}
            stroke="#e2e8f0"
            strokeWidth="1"
            strokeDasharray={index === ratios.length - 1 ? undefined : "4 4"}
          />
        );
      })}

      {ratios.map((ratio) => {
        const y = PAD.top + innerH * ratio;
        return (
          <g key={`ticks-${ratio}`}>
            <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
              {compact(maxBookings * (1 - ratio))}
            </text>
            <text
              x={PAD.left + innerW + 8}
              y={y + 4}
              textAnchor="start"
              fontSize="10"
              fill="#94a3b8"
            >
              {symbol}
              {compact(maxRevenue * (1 - ratio))}
            </text>
          </g>
        );
      })}

      {labels.map((label, index) => {
        if (index % labelStep !== 0 && index !== labels.length - 1) return null;
        return (
          <text
            key={`${label}-${index}`}
            x={x(index)}
            y={HEIGHT - 10}
            textAnchor="middle"
            fontSize="10"
            fill="#94a3b8"
          >
            {label}
          </text>
        );
      })}

      {revenueArea && <polygon points={revenueArea} fill="#3b82f6" opacity="0.08" />}
      {bookingArea && <polygon points={bookingArea} fill="#22c55e" opacity="0.1" />}
      {revenuePoints && (
        <polyline
          points={revenuePoints}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {bookingPoints && (
        <polyline
          points={bookingPoints}
          fill="none"
          stroke="#22c55e"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {bookings.map((value, index) => (
        <circle
          key={`b-${index}`}
          cx={x(index)}
          cy={yBookings(value)}
          r="3"
          fill="#fff"
          stroke="#22c55e"
          strokeWidth="2"
        />
      ))}
      {revenue.map((value, index) => (
        <circle
          key={`r-${index}`}
          cx={x(index)}
          cy={yRevenue(value)}
          r="3"
          fill="#fff"
          stroke="#3b82f6"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
