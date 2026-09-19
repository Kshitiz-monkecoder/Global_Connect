"use client";

import { useState } from "react";
import { getIcon } from "@/lib/icons";

const Eye = getIcon("Eye");
const EyeOff = getIcon("EyeOff");

interface AuthFieldProps {
  id: string;
  label: string;
  /** lucide-react icon name shown inside the field. */
  icon: string;
  placeholder: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
}

export default function AuthField({
  id,
  label,
  icon,
  placeholder,
  type = "text",
  autoComplete,
}: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const Icon = getIcon(icon);
  const isPassword = type === "password";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-auth-ink">
        {label}
      </label>
      <div className="flex items-center gap-3 rounded-xl border border-auth-line bg-white px-4 py-2.5 transition-colors focus-within:border-auth-forest">
        <Icon size={17} className="shrink-0 text-auth-faint" />
        <input
          id={id}
          name={id}
          type={isPassword && revealed ? "text" : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full bg-transparent text-sm text-auth-ink placeholder:text-auth-faint focus:outline-none"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? "Hide password" : "Show password"}
            className="shrink-0 text-auth-faint transition-colors hover:text-auth-ink"
          >
            {revealed ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
    </div>
  );
}
