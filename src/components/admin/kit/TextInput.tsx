import type { InputHTMLAttributes } from "react";
import { adminInputClass } from "./fieldStyles";

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export default function TextInput({
  className = "",
  invalid = false,
  ...props
}: TextInputProps) {
  return (
    <input
      {...props}
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      className={`${adminInputClass} ${
        invalid ? "border-red-300 focus:border-red-400 focus:ring-red-100" : ""
      } ${className}`.trim()}
    />
  );
}
