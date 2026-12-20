import Link from "next/link";
import Container from "@/components/layout/Container";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MarkdownContent from "@/components/content/MarkdownContent";
import { getI18n } from "@/lib/i18n/server";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");

export default async function LegalDocument({
  title,
  content,
}: {
  title: string;
  content: string;
}) {
  const { t } = await getI18n();
  return (
    <>
      <Header />
      <main className="flex-1 bg-white">
        <Container className="py-8 sm:py-12">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-sm text-body"
          >
            <Link href="/" className="transition-colors hover:text-brand-dark">
              {t.trip.home}
            </Link>
            <ChevronRight size={15} />
            <span className="font-medium text-ink">{title}</span>
          </nav>

          <div className="mx-auto mt-8 max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold-dark">
              {t.legal.information}
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              {title}
            </h1>
            <div className="mt-8">
              <MarkdownContent content={content} />
            </div>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
