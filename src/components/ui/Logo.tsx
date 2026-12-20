import Link from "next/link";

interface LogoProps {
  className?: string;
  width?: number;
  wordmarkClassName?: string;
  taglineClassName?: string;
  /** Fill of the inner chevron of the mark. */
  accent?: string;
}

/**
 * The MGR Global Connect brand lockup (mark + wordmark + tagline) as used in the
 * site header and footer, sized via props so it can sit on the auth screens.
 */
export default function Logo({
  className = "",
  width = 34,
  wordmarkClassName = "text-lg",
  taglineClassName = "text-[10px]",
  accent = "var(--color-brand-gold)",
}: LogoProps) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 ${className}`}>
      <svg
        width={width}
        height={width * (30 / 34)}
        viewBox="0 0 34 30"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M17 0L34 30H24.5L17 16.5L9.5 30H0L17 0Z"
          fill="currentColor"
          style={{ color: "#ffffff" }}
        />
        <path d="M17 9L26 26H21L17 18.5L13 26H8L17 9Z" fill={accent} />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`whitespace-nowrap font-sans font-bold tracking-wide text-white ${wordmarkClassName}`}
        >
          MGR GLOBAL CONNECT
        </span>
        <span
          className={`mt-0.5 font-medium uppercase tracking-[0.2em] text-white/70 ${taglineClassName}`}
        >
          Explore Beyond Limits
        </span>
      </span>
    </Link>
  );
}
