/**
 * Compact flag chips for the country cards on the contact page. Windows has
 * no flag emoji, so these are drawn as tiny inline SVGs instead.
 */
const EU_STAR_ANGLES = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

export default function RegionFlag({
  code,
  className = "",
}: {
  code: string;
  className?: string;
}) {
  const common = {
    viewBox: "0 0 24 16",
    className: `h-4 w-6 shrink-0 rounded-[3px] ring-1 ring-black/10 ${className}`,
    "aria-hidden": true as const,
  };

  switch (code) {
    case "IN":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#ffffff" />
          <rect width="24" height="5.33" fill="#FF9933" />
          <rect y="10.67" width="24" height="5.33" fill="#138808" />
          <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth="0.7" />
        </svg>
      );

    case "JP":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#ffffff" />
          <circle cx="12" cy="8" r="4.2" fill="#BC002D" />
        </svg>
      );

    case "AE":
      return (
        <svg {...common}>
          <rect x="6" width="18" height="16" fill="#ffffff" />
          <rect x="6" width="18" height="5.33" fill="#00732F" />
          <rect x="6" y="10.67" width="18" height="5.33" fill="#000000" />
          <rect width="6" height="16" fill="#FF0000" />
        </svg>
      );

    case "EU":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#003399" />
          {EU_STAR_ANGLES.map((a, i) => (
            <circle
              key={i}
              cx={12 + 4.1 * Math.cos(a)}
              cy={8 + 3.9 * Math.sin(a)}
              r="0.62"
              fill="#FFCC00"
            />
          ))}
        </svg>
      );

    case "US":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#ffffff" />
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} y={i * 2.4608} width="24" height="1.2308" fill="#B22234" />
          ))}
          <rect width="10.4" height="8.6154" fill="#3C3B6E" />
          {[1.6, 4.0, 6.4, 8.8].map((x) =>
            [1.4, 3.6, 5.8, 7.9].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="0.42" fill="#ffffff" />
            ))
          )}
        </svg>
      );

    case "SG":
      return (
        <svg {...common}>
          <rect width="24" height="8" fill="#ED2939" />
          <rect y="8" width="24" height="8" fill="#ffffff" />
          <circle cx="6.2" cy="4" r="2.6" fill="#ffffff" />
          <circle cx="8.1" cy="4" r="2.3" fill="#ED2939" />
          {[
            [8.6, 1.9],
            [10.4, 3.1],
            [9.7, 5.2],
            [7.5, 5.2],
            [6.8, 3.1],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="0.42" fill="#ffffff" />
          ))}
        </svg>
      );

    case "AU":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#00247D" />
          <path d="M0 0L12 8M12 0L0 8" stroke="#ffffff" strokeWidth="1.7" />
          <path d="M6 0V8M0 4H12" stroke="#ffffff" strokeWidth="2.7" />
          <path d="M6 0V8M0 4H12" stroke="#CF142B" strokeWidth="1.4" />
          <circle cx="4" cy="12.6" r="1.15" fill="#ffffff" />
          {[
            [18, 3.4],
            [20.6, 7.4],
            [18, 12.2],
            [15.6, 7.4],
            [9.6, 12.6],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="0.62" fill="#ffffff" />
          ))}
        </svg>
      );

    default:
      return null;
  }
}
