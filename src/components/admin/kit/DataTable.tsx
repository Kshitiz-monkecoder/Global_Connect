"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import EmptyState from "@/components/feedback/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import { getIcon } from "@/lib/icons";
import Pagination from "./Pagination";

const ArrowUpDown = getIcon("ArrowUpDown");
const Ellipsis = getIcon("Ellipsis");

export interface DataTableAction {
  label: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  sortable?: boolean;
  align?: "left" | "right" | "center";
  className?: string;
  headerClassName?: string;
  cell: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sort?: { key: string; direction: "asc" | "desc" };
  getRowActions?: (row: T) => DataTableAction[];
  emptyTitle?: string;
  emptyBody?: string;
  emptyAction?: ReactNode;
  loading?: boolean;
  caption?: string;
  mobileCard?: (row: T) => ReactNode;
  className?: string;
}

function RowActionsMenu({
  actions,
  label,
}: {
  actions: DataTableAction[];
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (actions.length === 0) return null;

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
      >
        <Ellipsis size={17} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-1 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl"
        >
          {actions.map((action) => {
            const classes = `block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
              action.disabled
                ? "cursor-not-allowed text-slate-300"
                : action.tone === "danger"
                  ? "text-red-600 hover:bg-red-50"
                  : "text-slate-700 hover:bg-slate-50"
            }`;
            if (action.href && !action.disabled) {
              if (action.external) {
                return (
                  <a
                    key={action.label}
                    href={action.href}
                    target="_blank"
                    rel="noreferrer"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className={classes}
                  >
                    {action.label}
                  </a>
                );
              }
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={classes}
                >
                  {action.label}
                </Link>
              );
            }
            return (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                disabled={action.disabled}
                onClick={() => {
                  setOpen(false);
                  action.onClick?.();
                }}
                className={classes}
              >
                {action.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Server-driven admin table: URL sort/pagination, actions, empty/loading and mobile cards. */
export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  total,
  page,
  pageSize,
  totalPages,
  sort,
  getRowActions,
  emptyTitle = "Nothing here yet",
  emptyBody,
  emptyAction,
  loading = false,
  caption,
  mobileCard,
  className = "",
}: DataTableProps<T>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const searchParamsString = searchParams.toString();

  const toggleSort = (key: string) => {
    const currentKey = searchParams.get("sort") ?? sort?.key;
    const currentDir = searchParams.get("dir") ?? sort?.direction ?? "asc";
    const nextDir = currentKey === key && currentDir === "asc" ? "desc" : "asc";
    const params = new URLSearchParams(searchParamsString);
    params.set("sort", key);
    params.set("dir", nextDir);
    params.delete("page");
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const alignClass = (align?: "left" | "right" | "center") =>
    align === "right"
      ? "text-right"
      : align === "center"
        ? "text-center"
        : "text-left";

  const skeletonRows = Array.from({ length: 6 });

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`.trim()}
      aria-busy={loading || pending || undefined}
    >
      {/* Mobile card fallback */}
      <div className="flex flex-col gap-3 p-4 md:hidden">
        {loading
          ? skeletonRows.map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 p-4"
              >
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="mt-3 h-3 w-full" />
                <Skeleton className="mt-2 h-3 w-2/3" />
              </div>
            ))
          : rows.map((row) => (
              <div
                key={rowKey(row)}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                {mobileCard ? (
                  mobileCard(row)
                ) : (
                  <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-2 text-sm">
                    {columns.map((column) => (
                      <div key={column.key} className="contents">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          {typeof column.header === "string"
                            ? column.header
                            : column.key}
                        </dt>
                        <dd className="min-w-0 text-slate-700">
                          {column.cell(row)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {getRowActions && (
                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-2">
                    <RowActionsMenu
                      actions={getRowActions(row)}
                      label={`Actions for ${rowKey(row)}`}
                    />
                  </div>
                )}
              </div>
            ))}
        {!loading && rows.length === 0 && (
          <EmptyState
            title={emptyTitle}
            body={emptyBody}
            action={emptyAction}
          />
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                {columns.map((column) => {
                  const active = sort?.key === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={
                        active
                          ? sort?.direction === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                      className={`sticky top-0 z-10 whitespace-nowrap bg-slate-50 px-4 py-3 font-semibold ${alignClass(
                        column.align
                      )} ${column.headerClassName ?? ""}`}
                    >
                      {column.sortable ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(column.key)}
                          className={`inline-flex items-center gap-1.5 uppercase tracking-wider transition-colors hover:text-slate-800 ${
                            active ? "text-slate-900" : ""
                          }`}
                        >
                          {column.header}
                          <ArrowUpDown
                            size={13}
                            className={active ? "text-brand-dark" : "text-slate-400"}
                          />
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  );
                })}
                {getRowActions && (
                  <th
                    scope="col"
                    className="sticky top-0 z-10 bg-slate-50 px-5 py-3 text-right font-semibold"
                  >
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading
                ? skeletonRows.map((_, index) => (
                    <tr key={`skeleton-${index}`}>
                      {columns.map((column) => (
                        <td key={column.key} className="px-4 py-4">
                          <Skeleton className="h-4 w-full max-w-[10rem]" />
                        </td>
                      ))}
                      {getRowActions && (
                        <td className="px-5 py-4">
                          <Skeleton className="ml-auto h-4 w-8" />
                        </td>
                      )}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr
                      key={rowKey(row)}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={`px-4 py-4 align-middle ${alignClass(
                            column.align
                          )} ${column.className ?? ""}`}
                        >
                          {column.cell(row)}
                        </td>
                      ))}
                      {getRowActions && (
                        <td className="px-5 py-4 text-right">
                          <RowActionsMenu
                            actions={getRowActions(row)}
                            label={`Actions for ${rowKey(row)}`}
                          />
                        </td>
                      )}
                    </tr>
                  ))}

              {!loading && rows.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length + (getRowActions ? 1 : 0)}
                    className="px-5 py-6"
                  >
                    <EmptyState
                      title={emptyTitle}
                      body={emptyBody}
                      action={emptyAction}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="hidden md:block">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
          />
        </div>
      </div>
    </div>
  );
}
