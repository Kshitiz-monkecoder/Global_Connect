"use client";

import { useState, type ReactNode } from "react";
import GalleryLightboxModal from "@/components/tours/detail/GalleryLightboxModal";

export default function GalleryLightboxButton({
  images,
  title,
  label,
  className = "",
  children,
}: {
  images: string[];
  title: string;
  label?: string;
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  if (images.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
        className={className}
      >
        {children ?? label}
      </button>
      <GalleryLightboxModal
        open={open}
        images={images}
        title={title}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
