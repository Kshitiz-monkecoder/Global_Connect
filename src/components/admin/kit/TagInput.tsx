"use client";

import { useState, type KeyboardEvent } from "react";
import { getIcon } from "@/lib/icons";

const X = getIcon("X");
const Plus = getIcon("Plus");

export interface TagInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  max?: number;
  disabled?: boolean;
  id?: string;
  invalid?: boolean;
}

export default function TagInput({
  value,
  onChange,
  placeholder = "Type and press Enter",
  suggestions = [],
  max = 30,
  disabled = false,
  id,
  invalid = false,
}: TagInputProps) {
  const [draft, setDraft] = useState("");

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/\s+/g, " ");
    if (!tag || disabled || value.length >= max) return;
    if (value.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
      setDraft("");
      return;
    }
    onChange([...value, tag]);
    setDraft("");
  };

  const removeAt = (index: number) => {
    if (disabled) return;
    onChange(value.filter((_, position) => position !== index));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(draft);
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      removeAt(value.length - 1);
    }
  };

  const remainingSuggestions = suggestions.filter(
    (suggestion) =>
      !value.some((tag) => tag.toLowerCase() === suggestion.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`flex flex-wrap items-center gap-1.5 rounded-xl border bg-white px-2.5 py-2 ${
          invalid
            ? "border-red-300 focus-within:border-red-400 focus-within:ring-2 focus-within:ring-red-100"
            : "border-slate-200 focus-within:border-brand-gold focus-within:ring-2 focus-within:ring-brand-gold/20"
        } ${disabled ? "bg-slate-50" : ""}`}
      >
        {value.map((tag, index) => (
          <span
            key={`${tag}-${index}`}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
          >
            {tag}
            {!disabled && (
              <button
                type="button"
                onClick={() => removeAt(index)}
                aria-label={`Remove ${tag}`}
                className="flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X size={11} />
              </button>
            )}
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={disabled || value.length >= max}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (draft.trim()) addTag(draft);
          }}
          placeholder={value.length >= max ? "Limit reached" : placeholder}
          className="min-w-[8rem] flex-1 border-0 bg-transparent px-1 py-0.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed"
        />
      </div>

      {remainingSuggestions.length > 0 && !disabled && value.length < max && (
        <div className="flex flex-wrap gap-1.5">
          {remainingSuggestions.slice(0, 12).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addTag(suggestion)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:border-brand-gold hover:text-brand-dark"
            >
              <Plus size={11} />
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
