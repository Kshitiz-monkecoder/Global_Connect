/**
 * Neutral placeholder block used to build loading skeletons. Purely
 * decorative — it is hidden from assistive tech, and the surrounding
 * loader is responsible for announcing the busy state.
 */
export default function Skeleton({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-md bg-line/70 motion-reduce:animate-none ${className}`}
    />
  );
}
