import type { ChartSeries } from "@/types/admin";

const WIDTH = 680;
const HEIGHT = 300;
const PAD = { top: 16, right: 24, bottom: 34, left: 52 };

function formatTick(value: number) {
  if (value >= 1000) {
    const thousands = value / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
  }
  return `${value}`;
}

interface BarChartProps {
  labels: string[];
  series: ChartSeries[];
  max: number;
  ticks?: number;
}

/** Grouped vertical bar chart. */
export default function BarChart({
  labels,
  series,
  max,
  ticks = 5,
}: BarChartProps) {
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const groupW = innerW / Math.max(labels.length, 1);
  const gap = 4;
  const barW = Math.min(
    16,
    (groupW * 0.62 - gap * (series.length - 1)) / series.length
  );
  const groupBarsW = barW * series.length + gap * (series.length - 1);

  const ratios = Array.from(
    { length: ticks },
    (_, index) => index / (ticks - 1)
  );

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-[300px] w-full"
      role="img"
      aria-label="Revenue overview"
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

      {labels.map((label, index) => {
        const groupCenter = PAD.left + groupW * index + groupW / 2;
        const startX = groupCenter - groupBarsW / 2;
        return (
          <g key={label}>
            {series.map((line, seriesIndex) => {
              const value = line.values[index] ?? 0;
              const barH = innerH * (value / max);
              return (
                <rect
                  key={line.label}
                  x={startX + seriesIndex * (barW + gap)}
                  y={PAD.top + innerH - barH}
                  width={barW}
                  height={barH}
                  rx={2}
                  fill={line.color}
                />
              );
            })}
            <text
              x={groupCenter}
              y={HEIGHT - 10}
              textAnchor="middle"
              fontSize="11"
              fill="#94a3b8"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
