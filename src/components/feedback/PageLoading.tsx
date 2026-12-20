export default function PageLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="mx-auto w-full max-w-[1360px] px-5 py-10 lg:px-10"
    >
      <div className="h-5 w-40 animate-pulse rounded-full bg-line/70" />
      <div className="mt-4 h-9 w-72 max-w-full animate-pulse rounded-xl bg-line/70" />
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-64 animate-pulse rounded-2xl border border-line bg-white"
          />
        ))}
      </div>
    </div>
  );
}
