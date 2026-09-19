import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/layout/Container";
import Button from "@/components/ui/Button";
import { getIcon } from "@/lib/icons";

const TriangleAlert = getIcon("TriangleAlert");
const ArrowRight = getIcon("ArrowRight");

export default function UnderConstruction({
  title,
  joke,
}: {
  title: string;
  joke: string;
}) {
  return (
    <>
      <Header />

      <main className="flex-1 bg-cream">
        <Container className="flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold-dark">
            <TriangleAlert size={28} />
          </span>

          <span className="mt-5 inline-flex items-center rounded-full bg-brand-dark/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-dark">
            Under Construction
          </span>

          <h1 className="mt-4 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            {title}
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-body">
            {joke}
          </p>

          <span
            aria-hidden="true"
            className="mt-8 flex items-center gap-1.5"
          >
            <span className="h-px w-10 border-t border-dashed border-brand-dark/30" />
            <span className="h-1.5 w-1.5 rounded-full bg-brand-gold" />
            <span className="h-px w-10 border-t border-dashed border-brand-dark/30" />
          </span>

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
