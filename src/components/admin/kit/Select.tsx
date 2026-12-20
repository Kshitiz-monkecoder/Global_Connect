import type { SelectHTMLAttributes } from "react";
import { adminInputClass } from "./fieldStyles";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export default function Select({
  className = "",
  invalid = false,
  children,
  ...props
}: SelectProps) {
  return (
    <select
      {...props}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      className={`${adminInputClass} pr-9 ${
        invalid ? "border-red-300 focus:border-red-400 focus:ring-red-100" : ""
      } ${className}`.trim()}
    >
      {children}
    </select>
  );
}
