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
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export interface GalleryUploaderProps {
  value: string[];
  onChange: (urls: string[]) => void;
  folder?: string;
  max?: number;
  label?: string;
  hint?: string;
  error?: string | null;
  disabled?: boolean;
}

export default function GalleryUploader({
  value,
  onChange,
  folder = "gallery",
  max = 12,
  label = "Gallery",
  hint = "Drag images here or click to upload. JPG, PNG or WebP up to 5 MB each.",
  error,
  disabled = false,
}: GalleryUploaderProps) {
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const uploadFiles = async (files: File[]) => {
    if (disabled || uploading) return;
    setLocalError(null);

    const room = Math.max(0, max - value.length);
    if (room === 0) {
      setLocalError(`Gallery is limited to ${max} images.`);
      return;
    }

    const batch = files.slice(0, room);
    if (files.length > room) {
      toast.error(`Gallery is limited to ${max} images.`);
    }

    setUploading(true);
    setProgress({ done: 0, total: batch.length });
    const handle = toast.loading(messages.upload.loading());
    const uploaded: string[] = [];

    try {
      for (let index = 0; index < batch.length; index += 1) {
        const file = batch[index];
        if (file.size === 0 || file.size > IMAGE_MAX_BYTES) {
          setLocalError(messages.upload.failure());
          continue;
        }
        const formData = new FormData();
        formData.set("file", file);
        formData.set("folder", folder);
        const result = await uploadImage(formData);
        if (result.ok) {
          uploaded.push(result.data.url);
        } else {
          setLocalError(result.error || messages.upload.failure());
        }
        setProgress({ done: index + 1, total: batch.length });
      }

      if (uploaded.length > 0) {
        onChange([...value, ...uploaded].slice(0, max));
      }
      if (uploaded.length === batch.length) {
        handle.update(messages.upload.success(), { kind: "success" });
      } else if (uploaded.length === 0) {
        handle.update(messages.upload.failure(), { kind: "error" });
      } else {
        handle.update(
          `${uploaded.length} of ${batch.length} images uploaded`,
          { kind: "error" }
        );
      }
    } catch {
      handle.update(messages.upload.failure(), { kind: "error" });
      setLocalError(messages.upload.failure());
    } finally {
      setUploading(false);
      setProgress({ done: 0, total: 0 });
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length > 0) void uploadFiles(files);
  };

  const showError = error ?? localError;

  return (
    <Field label={label} htmlFor={fieldId} hint={hint} error={showError}>
      <div className="flex flex-col gap-3">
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
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center text-sm font-medium transition-colors ${
            dragging
              ? "border-brand-gold bg-brand-gold/5 text-slate-700"
              : "border-slate-300 bg-slate-50 text-slate-600 hover:border-slate-400"
          } ${disabled || uploading ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <Upload size={16} />
          {uploading
            ? `Uploading ${progress.done}/${progress.total}…`
            : `Add images (${value.length}/${max})`}
        </div>

        {uploading && (
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total || 1}
            aria-valuenow={progress.done}
            className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-brand-gold transition-all"
              style={{
                width: `${progress.total ? (progress.done / progress.total) * 100 : 50}%`,
              }}
            />
          </div>
        )}

        {value.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {value.map((url, index) => (
              <li
                key={`${url}-${index}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
              >
                <Image
                  src={url}
                  alt={`Gallery image ${index + 1}`}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 50vw, 200px"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/45 px-1.5 py-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={index === 0 || disabled}
                      onClick={() => move(index, index - 1)}
                      aria-label={`Move image ${index + 1} earlier`}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-white hover:bg-white/20 disabled:opacity-30"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={index === value.length - 1 || disabled}
                      onClick={() => move(index, index + 1)}
                      aria-label={`Move image ${index + 1} later`}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-white hover:bg-white/20 disabled:opacity-30"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChange(value.filter((_, position) => position !== index))
                    }
                    aria-label={`Remove image ${index + 1}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-white hover:bg-red-500/80 disabled:opacity-30"
                  >
                    <X size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <input
          ref={inputRef}
          id={fieldId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled || uploading}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            if (files.length > 0) void uploadFiles(files);
          }}
          className="sr-only"
        />
      </div>
    </Field>
  );
}
