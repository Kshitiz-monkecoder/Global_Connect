"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { AnnouncementSetting } from "@/lib/site-settings";
import { getIcon } from "@/lib/icons";

const X = getIcon("X");

const toneClasses: Record<AnnouncementSetting["tone"], string> = {
  info: "bg-brand-dark text-white",
  success: "bg-emerald-700 text-white",
  warning: "bg-amber-500 text-brand-dark",
};

export default function AnnouncementBanner({
  announcement,
}: {
  announcement: AnnouncementSetting;
}) {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const text = announcement.text.trim();
  const storageKey = `gc-announcement:${text.slice(0, 80)}`;

  useEffect(() => {
    if (!announcement.active || !text) return;
    const timer = window.setTimeout(() => {
      try {
        if (window.localStorage.getItem(storageKey) === "1") {
          setDismissed(true);
        }
      } catch {
        // localStorage unavailable
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [announcement.active, storageKey, text]);

  if (!announcement.active || !text || dismissed) return null;
  if (pathname.startsWith("/admin")) return null;

  const tone = toneClasses[announcement.tone] ?? toneClasses.info;
  const link = announcement.link.trim();
  const internal = link.startsWith("/");

  return (
    <div className={`w-full ${tone}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium">
        <p className="text-center">
          {text}
          {link &&
            (internal ? (
              <Link href={link} className="ml-2 underline underline-offset-2">
                Learn more
              </Link>
            ) : (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 underline underline-offset-2"
              >
                Learn more
              </a>
            ))}
        </p>
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            setDismissed(true);
            try {
              window.localStorage.setItem(storageKey, "1");
            } catch {
              // localStorage unavailable
            }
          }}
          className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/10"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
