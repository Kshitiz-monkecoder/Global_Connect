"use client";

import {
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";
import { adminLabelClass } from "./fieldStyles";

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/** Label + hint + error wrapper. Injects `id`/`aria-describedby` into its child input. */
export default function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className = "",
  children,
}: FieldProps) {
  const reactId = useId();
  const id = htmlFor ?? reactId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  let child = children;
  if (isValidElement(children)) {
    const element = children as ReactElement<Record<string, unknown>>;
    const existing = element.props;
    child = cloneElement(element, {
      id: typeof existing.id === "string" ? existing.id : id,
      "aria-describedby":
        typeof existing["aria-describedby"] === "string"
          ? existing["aria-describedby"]
          : describedBy,
      "aria-invalid":
        existing["aria-invalid"] ?? (error ? true : undefined),
      "aria-required":
        existing["aria-required"] ?? (required ? true : undefined),
    });
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`.trim()}>
      <label htmlFor={id} className={adminLabelClass}>
        {label}
        {required && (
          <span className="ml-1 text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {child}
      {hint && (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
