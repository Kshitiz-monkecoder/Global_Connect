"use client";

import { getIcon } from "@/lib/icons";

const Download = getIcon("Download");
const ChevronDown = getIcon("ChevronDown");

interface ExportButtonProps {
  filename: string;
  header: string[];
  rows: Array<Array<string | number>>;
  label?: string;
}

function escapeCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

/** Exports a table to CSV (client-side, no backend needed). */
export default function ExportButton({
  filename,
  header,
  rows,
  label = "Export",
}: ExportButtonProps) {
  const exportCsv = () => {
    const csv = [header, ...rows]
      .map((cells) => cells.map(escapeCell).join(","))
      .join("\n");

    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      type="button"
      onClick={exportCsv}
      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
    >
      <Download size={16} />
      {label}
      <ChevronDown size={14} className="text-slate-400" />
    </button>
  );
}
