import Skeleton from "@/components/ui/Skeleton";

export default function AccountSkeleton({
  cards = 3,
}: {
  cards?: number;
}) {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-5">
      <div>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-2 h-4 w-72 max-w-full" />
      </div>
      {Array.from({ length: cards }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-line bg-white p-5 shadow-sm"
        >
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="mt-3 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      ))}
      <span className="sr-only">Loading&hellip;</span>
    </div>
  );
}
