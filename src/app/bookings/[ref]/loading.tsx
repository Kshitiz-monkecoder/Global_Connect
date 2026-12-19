import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import Skeleton from "@/components/ui/Skeleton";

export default function BookingConfirmationLoading() {
  return (
    <>
      <Header />
      <main className="flex-1 bg-cream/40">
        <Container className="py-8 sm:py-10">
          <div aria-busy="true" aria-live="polite" className="flex flex-col gap-6">
            <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="mt-4 h-9 w-2/3" />
              <Skeleton className="mt-3 h-4 w-1/3" />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="flex flex-col gap-5">
                <Skeleton className="h-40 w-full rounded-2xl" />
                <Skeleton className="h-48 w-full rounded-2xl" />
              </div>
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
            <span className="sr-only">Loading&hellip;</span>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
