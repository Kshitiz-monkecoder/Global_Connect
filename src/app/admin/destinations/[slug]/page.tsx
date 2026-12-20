import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DestinationForm from "@/components/admin/DestinationForm";
import PageHeader from "@/components/admin/kit/PageHeader";
import { requireAdmin } from "@/lib/auth/guards";
import { getIcon } from "@/lib/icons";
import { getAdminDestinationBySlug } from "@/server/queries/destinations";

export const metadata: Metadata = {
  title: "Edit destination | MGR Global Connect Admin",
  robots: { index: false, follow: false },
};

const ChevronLeft = getIcon("ChevronLeft");
const Eye = getIcon("Eye");

export default async function AdminDestinationEditPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireAdmin();
  const { slug } = await params;
  const destination = await getAdminDestinationBySlug(slug);
  if (!destination) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin/destinations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft size={15} />
          Back to destinations
        </Link>
      </div>

      <PageHeader
        title={destination.name}
        subtitle={`Edit the ${destination.name} destination page.`}
        actions={
          destination.isActive ? (
            <Link
              href={`/destinations/${destination.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Eye size={16} />
              View live page
            </Link>
          ) : null
        }
      />

      <DestinationForm country={destination} />
    </div>
  );
}
