import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import Spinner from "@/components/ui/Spinner";
import Skeleton from "@/components/ui/Skeleton";
import FlightCardSkeleton from "@/components/flights/FlightCardSkeleton";

const SEARCH_FIELDS = 5;

export default function FlightsLoading() {
  return (
    <>
      <Header />

      <main className="flex-1 bg-cream-dark">
        <Container className="py-6 sm:py-8">
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-6"
          >
            <p className="flex items-center justify-center gap-2 text-sm font-medium text-body">
              <Spinner size={16} />
              Fetching the latest fares
            </p>

            <div className="rounded-2xl border border-line bg-white p-3 shadow-sm sm:p-4">
              <div className="grid grid-cols-1 gap-2 lg:grid-cols-[1.2fr_auto_1.2fr_1fr_1fr_1.15fr_auto] lg:items-stretch lg:gap-0">
                {Array.from({ length: SEARCH_FIELDS }).map((_, index) => (
                  <div
                    key={index}
                    className="flex flex-col gap-2 px-3 py-2.5 lg:border-l lg:border-line lg:first:border-l-0"
                  >
                    <Skeleton className="h-2.5 w-16" />
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-2.5 w-20" />
                  </div>
                ))}
                <div className="lg:pl-3">
                  <Skeleton className="h-full min-h-11 w-full rounded-xl" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[240px_minmax(0,1fr)_280px] xl:items-start">
              <div className="order-2 rounded-2xl border border-line bg-white p-4 shadow-sm xl:order-none">
                <Skeleton className="h-4 w-24" />
                <div className="mt-4 flex flex-col gap-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="flex flex-col gap-2">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-9 w-full rounded-xl" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="order-first min-w-0 xl:order-none">
                <Skeleton className="h-7 w-72" />
                <Skeleton className="mt-3 h-3.5 w-56" />

                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-8 w-24 rounded-full" />
                  ))}
                </div>

                <div className="mt-4 flex flex-col gap-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <FlightCardSkeleton key={index} />
                  ))}
                </div>
              </div>

              <div className="order-3 flex flex-col gap-4 xl:order-none">
                <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
                  <Skeleton className="h-4 w-28" />
                  <div className="mt-4 flex flex-col gap-3">
                    <Skeleton className="h-9 w-full rounded-xl" />
                    <Skeleton className="h-9 w-full rounded-xl" />
                    <Skeleton className="h-9 w-full rounded-xl" />
                  </div>
                </div>
                <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="mt-4 h-20 w-full rounded-xl" />
                </div>
              </div>
            </div>
          </div>
        </Container>
      </main>

      <Footer />
    </>
  );
}
