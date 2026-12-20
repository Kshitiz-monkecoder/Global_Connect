"use client";

import type { ReactNode } from "react";
import { getIcon } from "@/lib/icons";

const ArrowUp = getIcon("ArrowUp");
const ArrowDown = getIcon("ArrowDown");
const Trash2 = getIcon("Trash2");
const Plus = getIcon("Plus");

export interface RepeaterItemHelpers<T> {
  index: number;
  update: (next: T) => void;
  moveUp: () => void;
  moveDown: () => void;
  remove: () => void;
}

export interface RepeaterProps<T> {
  items: T[];
  onChange: (items: T[]) => void;
  createItem: () => T;
  renderItem: (item: T, helpers: RepeaterItemHelpers<T>) => ReactNode;
  addLabel?: string;
  emptyLabel?: string;
  minItems?: number;
  maxItems?: number;
  className?: string;
}

/** Add / remove / reorder a list of rows. */
export default function Repeater<T>({
  items,
  onChange,
  createItem,
  renderItem,
  addLabel = "Add item",
  emptyLabel = "No items yet.",
  minItems = 0,
  maxItems = 100,
  className = "",
}: RepeaterProps<T>) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className={`flex flex-col gap-3 ${className}`.trim()}>
      {items.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
          {emptyLabel}
        </p>
      )}

      {items.map((item, index) => (
        <div
          key={index}
          className="rounded-xl border border-slate-200 bg-white p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Item {index + 1}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => move(index, index - 1)}
                disabled={index === 0}
                aria-label={`Move item ${index + 1} up`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                onClick={() => move(index, index + 1)}
                disabled={index === items.length - 1}
                aria-label={`Move item ${index + 1} down`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange(items.filter((_, position) => position !== index))
                }
                disabled={items.length <= minItems}
                aria-label={`Remove item ${index + 1}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {renderItem(item, {
            index,
            update: (nextItem) =>
              onChange(
                items.map((current, position) =>
                  position === index ? nextItem : current
                )
              ),
            moveUp: () => move(index, index - 1),
            moveDown: () => move(index, index + 1),
            remove: () =>
              onChange(items.filter((_, position) => position !== index)),
          })}
        </div>
      ))}

      {items.length < maxItems && (
        <button
          type="button"
          onClick={() => onChange([...items, createItem()])}
          className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-brand-gold hover:bg-slate-50 hover:text-slate-900"
        >
          <Plus size={15} />
          {addLabel}
        </button>
      )}
    </div>
  );
}
