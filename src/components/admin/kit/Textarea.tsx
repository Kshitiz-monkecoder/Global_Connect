import type { TextareaHTMLAttributes } from "react";
import { adminInputClass } from "./fieldStyles";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export default function Textarea({
  className = "",
  invalid = false,
  rows = 4,
  ...props
}: TextareaProps) {
  return (
    <textarea
      rows={rows}
      {...props}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      className={`${adminInputClass} resize-y ${
        invalid ? "border-red-300 focus:border-red-400 focus:ring-red-100" : ""
      } ${className}`.trim()}
    />
  );
}
