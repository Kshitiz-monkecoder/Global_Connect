"use client";

import { useId, useRef, useState } from "react";
import { useToast } from "@/components/feedback/ToastProvider";
import Field from "./Field";
import { getIcon } from "@/lib/icons";
import { DOCUMENT_MAX_BYTES } from "@/lib/admin/image";
import { messages } from "@/lib/messages";
import { uploadBrochure } from "@/server/actions/uploads";

const Upload = getIcon("Upload");
const X = getIcon("X");
const FileText = getIcon("FileText");

export interface PdfUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  hint?: string;
  error?: string | null;
  disabled?: boolean;
  id?: string;
}

export default function PdfUploader({
  value,
  onChange,
  label = "Brochure PDF",
  hint = "Optional PDF up to 10 MB.",
  error,
  disabled = false,
  id,
}: PdfUploaderProps) {
  const reactId = useId();
  const fieldId = id ?? reactId;
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const uploadFile = async (file: File) => {
    if (disabled || uploading) return;
    setLocalError(null);

    if (file.size === 0 || file.size > DOCUMENT_MAX_BYTES) {
      setLocalError(messages.upload.brochureFailure());
      toast.error(messages.upload.brochureFailure());
      return;
    }

    const formData = new FormData();
    formData.set("file", file);

    setUploading(true);
    const handle = toast.loading(messages.upload.brochureLoading());
    try {
      const result = await uploadBrochure(formData);
      if (result.ok) {
        handle.update(messages.upload.brochureSuccess(), { kind: "success" });
        onChange(result.data.url);
      } else {
        const message = result.error || messages.upload.brochureFailure();
        handle.update(message, { kind: "error" });
        setLocalError(message);
      }
    } catch {
      handle.update(messages.upload.brochureFailure(), { kind: "error" });
      setLocalError(messages.upload.brochureFailure());
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const showError = error ?? localError;

  return (
    <Field label={label} htmlFor={fieldId} hint={hint} error={showError}>
      <div className="flex flex-col gap-3">
        {value ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-slate-700 hover:text-brand-dark"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <FileText size={17} />
              </span>
              <span className="min-w-0">
                <span className="block truncate">View brochure</span>
                <span className="block truncate text-xs font-normal text-slate-400">
                  {value}
                </span>
              </span>
            </a>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Replace
              </button>
              <button
                type="button"
                aria-label="Remove brochure"
                disabled={disabled || uploading}
                onClick={() => {
                  onChange(null);
                  setLocalError(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-600 transition-colors hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Upload size={16} />
            {uploading ? messages.upload.brochureLoading() : "Upload brochure PDF"}
          </button>
        )}

        {uploading && (
          <div
            role="progressbar"
            aria-label="Uploading brochure"
            className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-gold" />
          </div>
        )}

        <input
          ref={inputRef}
          id={fieldId}
          type="file"
          accept="application/pdf,.pdf"
          disabled={disabled || uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadFile(file);
          }}
          className="sr-only"
        />
      </div>
    </Field>
  );
}
