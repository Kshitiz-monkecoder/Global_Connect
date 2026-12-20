"use client";

import { useId, type ReactNode } from "react";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
}

export default function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  name,
  id,
  className = "",
}: ToggleProps) {
  const reactId = useId();
  const inputId = id ?? reactId;

  const control = (
    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
      <input
        id={inputId}
        name={name}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`h-6 w-11 rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-gold/40 ${
          checked
            ? "border-brand-dark bg-brand-dark"
            : "border-slate-200 bg-slate-200"
        } ${disabled ? "opacity-50" : ""}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </span>
  );

  if (!label) {
    return (
      <span className={className}>
        <label htmlFor={inputId} className="inline-flex cursor-pointer items-center">
          {control}
        </label>
      </span>
    );
  }

  return (
    <label
      htmlFor={inputId}
      className={`flex cursor-pointer items-start gap-3 ${
        disabled ? "cursor-not-allowed opacity-60" : ""
      } ${className}`.trim()}
    >
      <span className="mt-0.5">{control}</span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs text-slate-500">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
