import Spinner from "@/components/ui/Spinner";
import Skeleton from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="flex min-h-screen flex-1 flex-col items-center justify-center gap-5 bg-cream px-6"
    >
      <Spinner size={28} className="text-brand-dark" />
      <span className="sr-only">Loading&hellip;</span>
      <div className="w-full max-w-md space-y-3" aria-hidden="true">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}
