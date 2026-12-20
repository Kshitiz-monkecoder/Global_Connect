"use client";

import Image from "next/image";
import { useId, useRef, useState, type DragEvent } from "react";
import { useToast } from "@/components/feedback/ToastProvider";
import Field from "./Field";
import { getIcon } from "@/lib/icons";
import { IMAGE_MAX_BYTES } from "@/lib/admin/image";
import { messages } from "@/lib/messages";
import { uploadImage } from "@/server/actions/uploads";

const Upload = getIcon("Upload");
const X = getIcon("X");

export interface ImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  folder?: string;
  label?: string;
  hint?: string;
  error?: string | null;
  disabled?: boolean;
  id?: string;
}

export default function ImageUploader({
  value,
  onChange,
  folder = "uploads",
  label = "Image",
  hint = "JPG, PNG or WebP up to 5 MB. Drag a file here or click to browse.",
  error,
  disabled = false,
  id,
}: ImageUploaderProps) {
  const reactId = useId();
  const fieldId = id ?? reactId;
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const uploadFile = async (file: File) => {
    if (disabled || uploading) return;
    setLocalError(null);

    if (file.size === 0 || file.size > IMAGE_MAX_BYTES) {
      setLocalError(messages.upload.failure());
      toast.error(messages.upload.failure());
      return;
    }

    const formData = new FormData();
    formData.set("file", file);
    formData.set("folder", folder);

    setUploading(true);
    const handle = toast.loading(messages.upload.loading());
    try {
      const result = await uploadImage(formData);
      if (result.ok) {
        handle.update(messages.upload.success(), { kind: "success" });
        onChange(result.data.url);
      } else {
        const message = result.error || messages.upload.failure();
        handle.update(message, { kind: "error" });
        setLocalError(message);
      }
    } catch {
      handle.update(messages.upload.failure(), { kind: "error" });
      setLocalError(messages.upload.failure());
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  const showError = error ?? localError;

  return (
    <Field label={label} htmlFor={fieldId} hint={hint} error={showError}>
      <div className="flex flex-col gap-3">
        {value ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <Image
              src={value}
              alt="Uploaded image preview"
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 480px"
              className="object-cover"
            />
            <div className="absolute right-2 top-2 flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => inputRef.current?.click()}
                className="rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-white disabled:opacity-50"
              >
                Replace
              </button>
              <button
                type="button"
                aria-label="Remove image"
                disabled={disabled || uploading}
                onClick={() => {
                  onChange(null);
                  setLocalError(null);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 text-slate-600 shadow-sm hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled || uploading}
            onClick={() => !disabled && !uploading && inputRef.current?.click()}
            onKeyDown={(event) => {
              if ((event.key === "Enter" || event.key === " ") && !disabled && !uploading) {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              if (!disabled && !uploading) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-10 text-center transition-colors ${
              dragging
                ? "border-brand-gold bg-brand-gold/5"
                : "border-slate-300 bg-slate-50 hover:border-slate-400"
            } ${disabled || uploading ? "cursor-not-allowed opacity-60" : ""}`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm">
              <Upload size={18} />
            </span>
            <span className="text-sm font-medium text-slate-600">
              {uploading ? messages.upload.loading() : "Drop an image or click to upload"}
            </span>
          </div>
        )}

        {uploading && (
          <div
            role="progressbar"
            aria-label="Uploading image"
            className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-gold" />
          </div>
        )}

        <input
          ref={inputRef}
          id={fieldId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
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
