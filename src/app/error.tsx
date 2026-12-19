"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-cream px-6 text-center">
      <h1 className="font-display text-2xl font-extrabold text-ink">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-sm text-body">
        We couldn&apos;t load this page. Please try again.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 rounded-full bg-brand-gold px-6 py-3 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-gold-dark"
      >
        Try again
      </button>
    </main>
  );
}
