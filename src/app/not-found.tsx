import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import { getIcon } from "@/lib/icons";

const ArrowRight = getIcon("ArrowRight");
const MapPin = getIcon("MapPin");

export const metadata: Metadata = {
  title: "Page not found | MGR Global Connect",
  description: "The page you are looking for could not be found.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex-1 bg-cream">
        <Container className="flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold-dark">
            <MapPin size={28} />
          </span>
          <span className="mt-5 inline-flex items-center rounded-full bg-brand-dark/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-dark">
            404
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            Page not found
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-body">
            The page you are looking for does not exist or may have moved.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button href="/" variant="dark" shape="rounded" size="md">
              Back to Home
            </Button>
            <Button
              href="/tours"
              variant="outline-dark"
              shape="rounded"
              size="md"
              icon={<ArrowRight size={16} />}
            >
              Browse Holiday Packages
            </Button>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
