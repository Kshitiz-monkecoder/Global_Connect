export default function TourFlag({
  code,
  label,
  size = 32,
}: {
  code: string;
  label: string;
  size?: number;
}) {
  const normalized = code.toUpperCase();

  if (normalized === "IN") {
    return (
      <svg
        width={size}
        height={Math.round(size * 0.69)}
        viewBox="0 0 32 22"
        role="img"
        aria-label={`${label} flag`}
        className="shrink-0 rounded-[3px]"
      >
        <rect width="32" height="22" fill="#ffffff" />
        <rect width="32" height="7.33" fill="#FF9933" />
        <rect y="14.67" width="32" height="7.33" fill="#138808" />
        <circle
          cx="16"
          cy="11"
          r="3"
          fill="none"
          stroke="#000080"
          strokeWidth="0.9"
        />
        <circle cx="16" cy="11" r="0.7" fill="#000080" />
      </svg>
    );
  }

  if (normalized === "JP") {
    return (
      <svg
        width={size}
        height={Math.round(size * 0.69)}
        viewBox="0 0 32 22"
        role="img"
        aria-label={`${label} flag`}
        className="shrink-0 rounded-[3px]"
      >
        <rect width="32" height="22" fill="#ffffff" />
        <circle cx="16" cy="11" r="5.8" fill="#BC002D" />
      </svg>
    );
  }

  return null;
}
