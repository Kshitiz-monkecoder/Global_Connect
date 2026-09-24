interface FlagIconProps {
  code: string;
  className?: string;
}

/** A 5-point star centred on the origin (outer r=1.5, inner r=0.62). */
const STAR = (() => {
  const points: string[] = [];
  for (let index = 0; index < 10; index += 1) {
    const angle = ((-90 + index * 36) * Math.PI) / 180;
    const radius = index % 2 === 0 ? 1.5 : 0.62;
    points.push(
      `${(Math.cos(angle) * radius).toFixed(2)},${(Math.sin(angle) * radius).toFixed(2)}`
    );
  }
  return points.join(" ");
})();

function Star({
  x,
  y,
  scale,
  fill,
}: {
  x: number;
  y: number;
  scale: number;
  fill: string;
}) {
  return (
    <polygon
      points={STAR}
      transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale})`}
      fill={fill}
    />
  );
}

function flagArt(code: string) {
  switch (code) {
    case "eu":
      return (
        <>
          <rect width="30" height="20" fill="#003399" />
          {Array.from({ length: 12 }).map((_, index) => {
            const angle = ((index * 30 - 90) * Math.PI) / 180;
            return (
              <Star
                key={index}
                x={15 + 6 * Math.cos(angle)}
                y={10 + 6 * Math.sin(angle)}
                scale={0.9}
                fill="#FFCC00"
              />
            );
          })}
        </>
      );
    case "ae":
      return (
        <>
          <rect width="30" height="20" fill="#ffffff" />
          <rect x="7.5" width="22.5" height="6.67" fill="#00732F" />
          <rect x="7.5" y="13.33" width="22.5" height="6.67" fill="#000000" />
          <rect width="7.5" height="20" fill="#FF0000" />
        </>
      );
    case "th":
      return (
        <>
          <rect width="30" height="20" fill="#F4F5F8" />
          <rect width="30" height="3.33" fill="#A51931" />
          <rect y="16.67" width="30" height="3.33" fill="#A51931" />
          <rect y="6.67" width="30" height="6.67" fill="#2D2A4A" />
        </>
      );
    case "sg":
      return (
        <>
          <rect width="30" height="10" fill="#EF3340" />
          <rect y="10" width="30" height="10" fill="#ffffff" />
          <circle cx="7.2" cy="5" r="3.1" fill="#ffffff" />
          <circle cx="8.7" cy="5" r="2.7" fill="#EF3340" />
          {Array.from({ length: 5 }).map((_, index) => {
            const angle = ((index * 72 - 90) * Math.PI) / 180;
            return (
              <Star
                key={index}
                x={12 + 2.3 * Math.cos(angle)}
                y={5 + 2.3 * Math.sin(angle)}
                scale={0.42}
                fill="#ffffff"
              />
            );
          })}
        </>
      );
    case "mv":
      return (
        <>
          <rect width="30" height="20" fill="#D21034" />
          <rect x="6" y="5" width="18" height="10" fill="#007E3A" />
          <circle cx="13.4" cy="10" r="3.3" fill="#ffffff" />
          <circle cx="15.2" cy="10" r="3" fill="#007E3A" />
        </>
      );
    default:
      return <rect width="30" height="20" fill="#cbd5e1" />;
  }
}

/** Circular country-flag badge (SVG, no network needed). */
export default function FlagIcon({ code, className = "" }: FlagIconProps) {
  return (
    <span
      className={`inline-flex h-8 w-8 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 ${className}`}
    >
      <svg
        viewBox="0 0 30 20"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-hidden="true"
      >
        {flagArt(code)}
      </svg>
    </span>
  );
}
