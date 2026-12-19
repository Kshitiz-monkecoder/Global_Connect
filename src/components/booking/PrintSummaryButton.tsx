"use client";

import { getIcon } from "@/lib/icons";

const Download = getIcon("Download");

export default function PrintSummaryButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-dark/30 px-6 py-3 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-dark/5 print:hidden"
    >
      <Download size={16} />
      Download summary
    </button>
  );
}
