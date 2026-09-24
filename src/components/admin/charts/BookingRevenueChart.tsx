import type { SeriesPoint } from "@/types/admin";

const WIDTH = 680;
const HEIGHT = 300;
const PAD = { top: 16, right: 56, bottom: 34, left: 48 };
const MAX_BOOKINGS = 1500;
const MAX_REVENUE = 60000;

const BOOKINGS_COLOR = "#22c55e";
const REVENUE_COLOR = "#3b82f6";

/** Dual-axis line chart: bookings (left) and revenue (right). */
export default function BookingRevenueChart({ data }: { data: SeriesPoint[] }) {
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;

  const x = (index: number) => PAD.left + stepX * index;
  const yBookings = (value: number) =>
    PAD.top + innerH * (1 - value / MAX_BOOKINGS);
  const yRevenue = (value: number) =>
    PAD.top + innerH * (1 - value / MAX_REVENUE);

  const bookingsPoints = data
    .map((point, index) => `${x(index)},${yBookings(point.bookings)}`)
    .join(" ");
  const revenuePoints = data
    .map((point, index) => `${x(index)},${yRevenue(point.revenue)}`)
    .join(" ");

  const baseline = PAD.top + innerH;
  const bookingsArea = `${PAD.left},${baseline} ${bookingsPoints} ${PAD.left + innerW},${baseline}`;
  const revenueArea = `${PAD.left},${baseline} ${revenuePoints} ${PAD.left + innerW},${baseline}`;

  const gridRows = [0, 0.25, 0.5, 0.75, 1];
  const leftLabels = ["1.5K", "1.1K", "750", "375", "0"];
  const rightLabels = ["60K", "45K", "30K", "15K", "0"];

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-[300px] w-full"
      role="img"
      aria-label="Bookings and revenue over the last week"
    >
      {gridRows.map((ratio, index) => {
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
            strokeDasharray={index === gridRows.length - 1 ? undefined : "4 4"}
          />
        );
      })}

      {gridRows.map((ratio, index) => {
        const y = PAD.top + innerH * ratio;
        return (
          <text
            key={`left-${ratio}`}
            x={PAD.left - 10}
            y={y + 4}
            textAnchor="end"
            fontSize="11"
            fill="#94a3b8"
          >
            {leftLabels[index]}
          </text>
        );
      })}

      {gridRows.map((ratio, index) => {
        const y = PAD.top + innerH * ratio;
        return (
          <text
            key={`right-${ratio}`}
            x={PAD.left + innerW + 10}
            y={y + 4}
            textAnchor="start"
            fontSize="11"
            fill="#94a3b8"
          >
            {rightLabels[index]}
          </text>
        );
      })}

      {data.map((point, index) => (
        <text
          key={point.label}
          x={x(index)}
          y={HEIGHT - 10}
          textAnchor="middle"
          fontSize="11"
          fill="#94a3b8"
        >
          {point.label}
        </text>
      ))}

      <polygon points={revenueArea} fill={REVENUE_COLOR} opacity="0.08" />
      <polygon points={bookingsArea} fill={BOOKINGS_COLOR} opacity="0.1" />

      <polyline
        points={revenuePoints}
        fill="none"
        stroke={REVENUE_COLOR}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={bookingsPoints}
        fill="none"
        stroke={BOOKINGS_COLOR}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {data.map((point, index) => (
        <circle
          key={`booking-dot-${index}`}
          cx={x(index)}
          cy={yBookings(point.bookings)}
          r="3.5"
          fill="#ffffff"
          stroke={BOOKINGS_COLOR}
          strokeWidth="2"
        />
      ))}
      {data.map((point, index) => (
        <circle
          key={`revenue-dot-${index}`}
          cx={x(index)}
          cy={yRevenue(point.revenue)}
          r="3.5"
          fill="#ffffff"
          stroke={REVENUE_COLOR}
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
