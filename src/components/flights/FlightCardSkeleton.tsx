import Skeleton from "@/components/ui/Skeleton";

/** Mirrors FlightCard's layout so results don't shift when they arrive. */
export default function FlightCardSkeleton() {
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>

        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-[112px_92px_minmax(0,1fr)_92px_150px] md:items-center">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Skeleton className="h-3.5 w-20" />
          </div>

          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-3 w-10" />
            <Skeleton className="h-2.5 w-16" />
          </div>

          <div className="flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-px w-full" />
            <Skeleton className="h-2.5 w-20" />
          </div>

          <div className="flex flex-col gap-1.5 md:items-end">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-3 w-10" />
            <Skeleton className="h-2.5 w-16" />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-line pt-3 md:flex-col md:items-stretch md:border-t-0 md:pt-0">
            <div className="flex flex-col gap-1.5 md:items-end">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-2.5 w-14" />
            </div>
            <Skeleton className="h-10 w-24 rounded-xl" />
          </div>
        </div>
      </div>
    </article>
  );
}
