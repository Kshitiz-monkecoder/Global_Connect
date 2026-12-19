"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import Spinner from "@/components/ui/Spinner";
import { getIcon } from "@/lib/icons";

export type ToastKind = "success" | "error" | "info" | "loading";

export interface ToastAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface ToastOptions {
  duration?: number;
  action?: ToastAction;
}

export interface ToastUpdateOptions {
  kind?: ToastKind;
  duration?: number;
  action?: ToastAction;
}

export interface ToastHandle {
  id: string;
  update: (message: string, options?: ToastUpdateOptions) => void;
  dismiss: () => void;
}

export interface ToastApi {
  success: (message: string, options?: ToastOptions) => ToastHandle;
  error: (message: string, options?: ToastOptions) => ToastHandle;
  info: (message: string, options?: ToastOptions) => ToastHandle;
  loading: (message: string) => ToastHandle;
}

interface ToastItemData {
  id: string;
  kind: ToastKind;
  message: string;
  duration: number;
  revision: number;
  createdAt: number;
  action?: ToastAction;
}

const MAX_TOASTS = 4;
const DEFAULT_DURATION = 4000;
const ERROR_DURATION = 7000;

let toastSeq = 0;
let revisionSeq = 0;

function nextToastId(): string {
  toastSeq += 1;
  return `toast-${toastSeq}`;
}

function nextRevision(): number {
  revisionSeq += 1;
  return revisionSeq;
}

function durationFor(kind: ToastKind): number {
  return kind === "error" ? ERROR_DURATION : DEFAULT_DURATION;
}

const ToastContext = createContext<ToastApi | null>(null);

type UpdateToast = (
  id: string,
  message: string,
  options?: ToastUpdateOptions
) => void;

function makeHandle(
  id: string,
  update: UpdateToast,
  dismiss: (id: string) => void
): ToastHandle {
  return {
    id,
    update: (message, options) => update(id, message, options),
    dismiss: () => dismiss(id),
  };
}

const Check = getIcon("Check");
const TriangleAlert = getIcon("TriangleAlert");
const Info = getIcon("Info");
const X = getIcon("X");

const kindStyles: Record<ToastKind, { border: string; icon: string }> = {
  success: {
    border: "border-auth-lime/70",
    icon: "bg-auth-lime-soft text-auth-forest",
  },
  error: {
    border: "border-red-200",
    icon: "bg-red-50 text-red-600",
  },
  info: {
    border: "border-line",
    icon: "bg-cream text-brand-dark",
  },
  loading: {
    border: "border-line",
    icon: "bg-cream text-brand-dark",
  },
};

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItemData;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(toast.duration);
  const revisionRef = useRef(toast.revision);

  useEffect(() => {
    if (revisionRef.current !== toast.revision) {
      revisionRef.current = toast.revision;
      remainingRef.current = toast.duration;
    }

    if (paused) return;

    const startedAt = Date.now();
    const timer = window.setTimeout(
      () => onDismiss(toast.id),
      remainingRef.current
    );

    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startedAt)
      );
    };
  }, [toast.id, toast.revision, toast.duration, paused, onDismiss]);

  const isError = toast.kind === "error";
  const Icon =
    toast.kind === "success"
      ? Check
      : toast.kind === "error"
        ? TriangleAlert
        : Info;

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto flex w-full items-start gap-3 rounded-2xl border bg-white p-4 shadow-2xl shadow-black/10 sm:w-auto sm:min-w-[320px] sm:max-w-sm ${kindStyles[toast.kind].border}`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${kindStyles[toast.kind].icon}`}
      >
        {toast.kind === "loading" ? (
          <Spinner size={18} />
        ) : (
          <Icon size={18} />
        )}
      </span>
      <p className="min-w-0 flex-1 break-words pt-1 text-sm font-medium text-ink">
        {toast.message}
      </p>
      {toast.action &&
        (toast.action.href ? (
          <Link
            href={toast.action.href}
            onClick={() => {
              toast.action?.onClick?.();
              onDismiss(toast.id);
            }}
            className="shrink-0 self-center text-sm font-semibold text-brand-gold-dark hover:underline"
          >
            {toast.action.label}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              toast.action?.onClick?.();
              onDismiss(toast.id);
            }}
            className="shrink-0 self-center text-sm font-semibold text-brand-gold-dark hover:underline"
          >
            {toast.action.label}
          </button>
        ))}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Close notification"
        className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-body transition-colors hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItemData[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const updateToast = useCallback<UpdateToast>(
    (id, message, options) => {
      setToasts((prev) => {
        const existing = prev.find((toast) => toast.id === id);
        const kind = options?.kind ?? existing?.kind ?? "info";
        const next: ToastItemData = {
          id,
          kind,
          message,
          duration: options?.duration ?? durationFor(kind),
          revision: nextRevision(),
          createdAt: existing?.createdAt ?? Date.now(),
          action: options?.action ?? existing?.action,
        };

        if (!existing) {
          return [...prev, next].slice(-MAX_TOASTS);
        }

        return prev.map((toast) => (toast.id === id ? next : toast));
      });
    },
    []
  );

  const push = useCallback(
    (kind: ToastKind, message: string, options?: ToastOptions): ToastHandle => {
      const id = nextToastId();
      const next: ToastItemData = {
        id,
        kind,
        message,
        duration: options?.duration ?? durationFor(kind),
        revision: nextRevision(),
        createdAt: Date.now(),
        action: options?.action,
      };
      setToasts((prev) => [...prev, next].slice(-MAX_TOASTS));
      return makeHandle(id, updateToast, dismiss);
    },
    [dismiss, updateToast]
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (message, options) => push("success", message, options),
      error: (message, options) => push("error", message, options),
      info: (message, options) => push("info", message, options),
      loading: (message) => push("loading", message),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 top-4 z-40 flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:w-full sm:max-w-sm sm:items-end">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
