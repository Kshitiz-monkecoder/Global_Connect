"use client";

import Image from "next/image";
import Link from "next/link";
import StatusChip from "@/components/admin/kit/StatusChip";
import Toggle from "@/components/admin/kit/Toggle";
import { useConfirm } from "@/components/feedback/ConfirmDialog";
import { useServerAction } from "@/lib/hooks/useServerAction";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { setCountryActive } from "@/server/actions/destinations";
import type { AdminDestination } from "@/types/admin";

const Pencil = getIcon("Pencil");
const Eye = getIcon("Eye");

export default function DestinationAdminCard({
  destination,
}: {
  destination: AdminDestination;
}) {
  const confirm = useConfirm();
  const { run, pending } = useServerAction(setCountryActive, {
    loading: messages.destinations.loading(),
    success: (data) =>
      data.isActive
        ? messages.destinations.live(data.name)
        : messages.destinations.hidden(data.name),
  });

  const handleToggle = async (next: boolean) => {
    if (!next) {
      const confirmed = await confirm({
        title: `Hide ${destination.name}?`,
        description: messages.destinations.hideConfirm(
          destination.name,
          destination.publishedTrips
        ),
        confirmLabel: "Hide destination",
        cancelLabel: "Cancel",
        tone: "danger",
      });
      if (!confirmed) return;
    }
    run({ slug: destination.slug, isActive: next });
  };

  return (
    <article
      aria-busy={pending || undefined}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="relative aspect-[16/9] w-full bg-slate-100">
        <Image
          src={destination.cardImage || destination.heroImage}
          alt={destination.name}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
        <div className="absolute left-4 top-4">
          <StatusChip
            status={destination.isActive ? "active" : "inactive"}
            label={destination.isActive ? "Live" : "Hidden"}
            className="shadow-sm"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-sans text-lg font-bold text-slate-900">
              {destination.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              /destinations/{destination.slug} · code {destination.code}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            Order {destination.sortOrder}
          </span>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          {destination.tagline}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
            {destination.publishedTrips} published
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
            {destination.draftTrips} {destination.draftTrips === 1 ? "draft" : "drafts"}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <Toggle
            checked={destination.isActive}
            onChange={(next) => void handleToggle(next)}
            disabled={pending}
            label="Visible on site"
          />

          <div className="flex items-center gap-2">
            {destination.isActive && (
              <Link
                href={`/destinations/${destination.slug}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
              >
                <Eye size={14} />
                View
              </Link>
            )}
            <Link
              href={`/admin/destinations/${destination.slug}`}
              className="flex items-center gap-1.5 rounded-xl bg-brand-dark px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-dark-2"
            >
              <Pencil size={14} />
              Edit
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
