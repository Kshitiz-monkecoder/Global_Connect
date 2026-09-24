import type { ChartSeries } from "@/types/admin";

const WIDTH = 680;
const HEIGHT = 300;
const PAD = { top: 16, right: 24, bottom: 34, left: 48 };

function formatTick(value: number) {
  if (value >= 1000) {
    const thousands = value / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
  }
  return `${value}`;
}

interface MultiLineChartProps {
  labels: string[];
  series: ChartSeries[];
  max: number;
  /** Number of y-axis ticks (default 5). */
  ticks?: number;
}

/** Multi-series line chart on a single y-axis. */
export default function MultiLineChart({
  labels,
  series,
  max,
  ticks = 5,
}: MultiLineChartProps) {
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const stepX = labels.length > 1 ? innerW / (labels.length - 1) : 0;

  const x = (index: number) => PAD.left + stepX * index;
  const y = (value: number) => PAD.top + innerH * (1 - value / max);

  const ratios = Array.from({ length: ticks }, (_, index) => index / (ticks - 1));

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-[300px] w-full"
      role="img"
      aria-label="Hotel listings overview"
    >
      {ratios.map((ratio, index) => {
        const lineY = PAD.top + innerH * ratio;
        return (
          <line
            key={`grid-${index}`}
            x1={PAD.left}
            x2={PAD.left + innerW}
            y1={lineY}
            y2={lineY}
            stroke="#e2e8f0"
            strokeWidth="1"
            strokeDasharray={index === ratios.length - 1 ? undefined : "4 4"}
          />
        );
      })}

      {ratios.map((ratio, index) => {
        const lineY = PAD.top + innerH * ratio;
        return (
          <text
            key={`tick-${index}`}
            x={PAD.left - 10}
            y={lineY + 4}
            textAnchor="end"
            fontSize="11"
            fill="#94a3b8"
          >
            {formatTick(max * (1 - ratio))}
          </text>
        );
      })}

      {labels.map((label, index) => (
        <text
          key={label}
          x={x(index)}
          y={HEIGHT - 10}
          textAnchor="middle"
          fontSize="11"
          fill="#94a3b8"
        >
          {label}
        </text>
      ))}

      {series.map((line) => {
        const points = line.values
          .map((value, index) => `${x(index)},${y(value)}`)
          .join(" ");
        const area = `${PAD.left},${PAD.top + innerH} ${points} ${PAD.left + innerW},${PAD.top + innerH}`;
        return (
          <g key={line.label}>
            <polygon points={area} fill={line.color} opacity="0.06" />
            <polyline
              points={points}
              fill="none"
              stroke={line.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {line.values.map((value, index) => (
              <circle
                key={`${line.label}-${index}`}
                cx={x(index)}
                cy={y(value)}
                r="3.5"
                fill="#ffffff"
                stroke={line.color}
                strokeWidth="2"
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
