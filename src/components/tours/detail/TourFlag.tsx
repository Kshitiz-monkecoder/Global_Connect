/**
 * Windows/Chrome does not render regional-indicator flag emoji, so tour
 * flags are drawn as small inline SVGs keyed by ISO country code.
 */
export default function TourFlag({
  code,
  label,
  size = 32,
}: {
  code: string;
  label: string;
  size?: number;
}) {
  if (code !== "CH") {
    return null;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="img"
      aria-label={label}
      className="shrink-0 rounded-[3px]"
    >
      <rect width="32" height="32" fill="#d52b1e" />
      <rect x="13" y="6" width="6" height="20" fill="#ffffff" />
      <rect x="6" y="13" width="20" height="6" fill="#ffffff" />
    </svg>
  );
}
