/**
 * Page numbers to render, inserting "..." gaps for large page counts.
 * e.g. current=1,total=106 -> [1, 2, "...", 106]
 */
export function pageList(current: number, total: number): Array<number | "..."> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...wanted]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const output: Array<number | "..."> = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous && page - previous > 1) output.push("...");
    output.push(page);
    previous = page;
  }
  return output;
}
