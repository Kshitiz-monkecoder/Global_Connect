"use client";

import { getIcon } from "@/lib/icons";

const Download = getIcon("Download");
const ChevronDown = getIcon("ChevronDown");

const buttonClass =
  "flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50";

interface ClientExportProps {
  filename: string;
  header: string[];
  rows: Array<Array<string | number>>;
  label?: string;
  exportHref?: never;
}

interface ServerExportProps {
  filename?: string;
  header?: never;
  rows?: never;
  label?: string;
  /** Link to an authenticated route handler that streams CSV for the whole filtered set. */
  exportHref: string;
}

export type ExportButtonProps = ClientExportProps | ServerExportProps;

function escapeCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

/**
 * Exports a table to CSV. Pass `exportHref` for a server-side export of the
 * whole filtered set, or `header`/`rows` for a quick client-side export.
 */
export default function ExportButton(props: ExportButtonProps) {
  const label = props.label ?? "Export";

  if (typeof props.exportHref === "string") {
    return (
      <a href={props.exportHref} download className={buttonClass}>
        <Download size={16} />
        {label}
        <ChevronDown size={14} className="text-slate-400" />
      </a>
    );
  }

  const exportCsv = () => {
    const csv = [props.header, ...props.rows]
      .map((cells) => cells.map(escapeCell).join(","))
      .join("\n");

    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = props.filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button type="button" onClick={exportCsv} className={buttonClass}>
      <Download size={16} />
      {label}
      <ChevronDown size={14} className="text-slate-400" />
    </button>
  );
}
