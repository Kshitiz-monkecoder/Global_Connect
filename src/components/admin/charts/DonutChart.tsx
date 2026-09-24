import type { StatusSlice } from "@/types/admin";

interface DonutChartProps {
  slices: StatusSlice[];
  centerValue: string;
  centerLabel: string;
}

/** Donut chart built from stroked circles (no chart library needed). */
export default function DonutChart({
  slices,
  centerValue,
  centerLabel,
}: DonutChartProps) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = slices.map((slice, index) => {
    const previous = slices
      .slice(0, index)
      .reduce((sum, item) => sum + item.value, 0);

    return {
      label: slice.label,
      color: slice.color,
      length: (slice.value / total) * circumference,
      dashOffset: -(previous / total) * circumference,
    };
  });

  // Keep the centre value inside the donut hole (inner diameter ≈ 94 units)
  // — long values like "₹24,58,320" would otherwise cross the ring.
  const holeDiameter = (radius - 9) * 2;
  const valueFontSize = Math.max(
    12,
    Math.min(
      22,
      Math.floor((holeDiameter - 10) / Math.max(centerValue.length * 0.6, 1))
    )
  );

  return (
    <svg
      viewBox="0 0 160 160"
      className="h-44 w-44"
      role="img"
      aria-label={`${centerLabel} distribution`}
    >
      <circle
        cx="80"
        cy="80"
        r={radius}
        fill="none"
        stroke="#eef2f7"
        strokeWidth="18"
      />
      <g transform="rotate(-90 80 80)">
        {segments.map((segment) => (
          <circle
            key={segment.label}
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth="18"
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={segment.dashOffset}
          />
        ))}
      </g>
      <text
        x="80"
        y="76"
        textAnchor="middle"
        fontSize={valueFontSize}
        fontWeight="700"
        fill="#16241c"
      >
        {centerValue}
      </text>
      <text x="80" y="96" textAnchor="middle" fontSize="11" fill="#5c685f">
        {centerLabel}
      </text>
    </svg>
  );
}
