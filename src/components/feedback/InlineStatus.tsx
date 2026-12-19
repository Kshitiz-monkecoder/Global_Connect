"use client";

import { useEffect, useState } from "react";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";

const Check = getIcon("Check");

function FadingStatus({
  message,
  duration,
  className,
}: {
  message: string;
  duration: number;
  className: string;
}) {
  const [faded, setFaded] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setFaded(true), duration);
    return () => window.clearTimeout(timer);
  }, [duration, message]);

  return (
    <span
      role="status"
      aria-live="polite"
      aria-hidden={faded || undefined}
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-auth-forest transition-opacity duration-500 ${
        faded ? "opacity-0" : "opacity-100"
      } ${className}`}
    >
      <Check size={14} aria-hidden="true" />
      {message}
    </span>
  );
}

export default function InlineStatus({
  show = true,
  message = messages.common.savedJustNow(),
  duration = 2500,
  className = "",
}: {
  show?: boolean;
  message?: string;
  duration?: number;
  className?: string;
}) {
  if (!show) return null;

  return (
    <FadingStatus
      key={`${message}-${duration}`}
      message={message}
      duration={duration}
      className={className}
    />
  );
}
