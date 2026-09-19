import Container from "@/components/layout/Container";
import Navbar from "@/components/navigation/Navbar";

/**
 * Solid-background header for interior pages that don't have a
 * full-bleed hero image behind the navigation (e.g. /tours, /about).
 * The homepage renders <Navbar /> directly inside <Hero /> so it can
 * float transparently over the hero photograph.
 */
export default function Header() {
  return (
    <header className="bg-brand-dark">
      <Container>
        <Navbar />
      </Container>
    </header>
  );
}
