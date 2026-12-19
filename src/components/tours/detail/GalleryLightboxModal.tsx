"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { getIcon } from "@/lib/icons";

const X = getIcon("X");
const ChevronLeft = getIcon("ChevronLeft");
const ChevronRight = getIcon("ChevronRight");

export default function GalleryLightboxModal({
  open,
  images,
  title,
  index,
  onIndexChange,
  onClose,
}: {
  open: boolean;
  images: string[];
  title: string;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const latestRef = useRef({ index, imagesLength: images.length, onIndexChange, onClose });

  useEffect(() => {
    latestRef.current = {
      index,
      imagesLength: images.length,
      onIndexChange,
      onClose,
    };
  }, [index, images.length, onIndexChange, onClose]);

  useEffect(() => {
    if (!open) return;

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      const latest = latestRef.current;

      if (event.key === "Escape") {
        event.preventDefault();
        latest.onClose();
        return;
      }

      if (event.key === "ArrowLeft" && latest.imagesLength > 1) {
        event.preventDefault();
        latest.onIndexChange(
          (latest.index - 1 + latest.imagesLength) % latest.imagesLength
        );
        return;
      }

      if (event.key === "ArrowRight" && latest.imagesLength > 1) {
        event.preventDefault();
        latest.onIndexChange((latest.index + 1) % latest.imagesLength);
        return;
      }

      if (event.key === "Tab") {
        const nodes = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>(
            "button:not([disabled])"
          ) ?? []
        );
        if (nodes.length === 0) {
          event.preventDefault();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement;
        if (
          event.shiftKey &&
          (active === first || !dialogRef.current?.contains(active))
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (active === last || !dialogRef.current?.contains(active))
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open]);

  if (!open || images.length === 0) return null;

  const safeIndex = Math.min(Math.max(index, 0), images.length - 1);
  const image = images[safeIndex];

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${title} gallery`}
        tabIndex={-1}
        className="relative flex h-full max-h-[90vh] w-full max-w-5xl flex-col gap-3 focus:outline-none"
      >
        <div className="flex items-center justify-between gap-4 text-white">
          <p className="text-sm font-semibold">
            {title}{" "}
            <span className="text-white/60">
              ({safeIndex + 1} / {images.length})
            </span>
          </p>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close gallery"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-black">
          <Image
            key={`${image}-${safeIndex}`}
            src={image}
            alt={`${title} gallery image ${safeIndex + 1}`}
            fill
            sizes="100vw"
            className="object-contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  onIndexChange(
                    (safeIndex - 1 + images.length) % images.length
                  )
                }
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => onIndexChange((safeIndex + 1) % images.length)}
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
