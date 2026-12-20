"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { pageList } from "@/lib/admin/pagination";
import { getIcon } from "@/lib/icons";

const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  pageSize?: number;
  paramKey?: string;
  className?: string;
}

export default function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  paramKey = "page",
  className = "",
}: PaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const totalPagesSafe = Math.max(1, totalPages);
  const currentPage = Math.min(Math.max(1, page), totalPagesSafe);
  const pages = pageList(currentPage, totalPagesSafe);

  const hrefFor = (target: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (target <= 1) params.delete(paramKey);
    else params.set(paramKey, String(target));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };

  const start = total !== undefined && pageSize ? (currentPage - 1) * pageSize : 0;
  const end =
    total !== undefined && pageSize
      ? Math.min(start + pageSize, total)
      : 0;

  return (
    <div
      className={`flex flex-col items-center justify-between gap-3 border-t border-slate-100 p-5 sm:flex-row ${className}`.trim()}
    >
      {total !== undefined && pageSize ? (
        <p className="text-sm text-slate-500">
          Showing {total === 0 ? 0 : start + 1} - {end} of {total}
        </p>
      ) : (
        <span />
      )}

      <nav aria-label="Pagination" className="flex items-center gap-1">
        {currentPage > 1 ? (
          <Link
            href={hrefFor(currentPage - 1)}
            scroll={false}
            aria-label="Previous page"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50"
          >
            <ChevronLeft size={16} />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-300"
          >
            <ChevronLeft size={16} />
          </span>
        )}

        {pages.map((value, index) =>
          value === "..." ? (
            <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-slate-400">
              &hellip;
            </span>
          ) : (
            <Link
              key={value}
              href={hrefFor(value)}
              scroll={false}
              aria-current={value === currentPage ? "page" : undefined}
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-semibold transition-colors ${
                value === currentPage
                  ? "bg-brand-dark text-white"
                  : "border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {value}
            </Link>
          )
        )}

        {currentPage < totalPagesSafe ? (
          <Link
            href={hrefFor(currentPage + 1)}
            scroll={false}
            aria-label="Next page"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50"
          >
            <ChevronRight size={16} />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-300"
          >
            <ChevronRight size={16} />
          </span>
        )}
      </nav>
    </div>
  );
}
