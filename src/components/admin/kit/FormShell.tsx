"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type FormHTMLAttributes,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import ActionButton from "@/components/feedback/ActionButton";
import FormError from "@/components/feedback/FormError";
import Button from "@/components/ui/Button";
import { messages } from "@/lib/messages";

export interface FormShellProps
  extends Omit<FormHTMLAttributes<HTMLFormElement>, "children" | "action" | "onSubmit"> {
  children: ReactNode;
  /** Preferred: async handler so the shell can track success/error. */
  onSubmit?: (formData: FormData) => Promise<void> | void;
  /** Native/server form action (pair with a submit button). */
  action?: FormHTMLAttributes<HTMLFormElement>["action"];
  submitLabel?: string;
  discardLabel?: string;
  onDiscard?: () => void;
  saveDisabled?: boolean;
  /** External dirty flag for forms whose state is controlled outside DOM inputs. */
  hasChanges?: boolean;
  className?: string;
  barClassName?: string;
}

function SaveBar({
  dirty,
  busy,
  saveDisabled,
  submitLabel,
  discardLabel,
  onDiscard,
  barClassName,
}: {
  dirty: boolean;
  busy: boolean;
  saveDisabled: boolean;
  submitLabel: string;
  discardLabel: string;
  onDiscard: () => void;
  barClassName: string;
}) {
  const { pending } = useFormStatus();
  const isBusy = busy || pending;

  return (
    <div
      className={`sticky bottom-0 z-20 mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between ${barClassName}`.trim()}
    >
      <p
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 text-sm font-medium text-slate-600"
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${
            isBusy
              ? "animate-pulse bg-brand-gold"
              : dirty
                ? "bg-amber-500"
                : "bg-emerald-500"
          }`}
        />
        {isBusy
          ? messages.admin.loading("changes")
          : dirty
            ? "Unsaved changes"
            : "All changes saved"}
      </p>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline-dark"
          size="sm"
          shape="rounded"
          disabled={!dirty || isBusy}
          onClick={onDiscard}
        >
          {discardLabel}
        </Button>
        <ActionButton
          type="submit"
          variant="dark"
          size="sm"
          shape="rounded"
          pending={isBusy}
          pendingLabel={messages.admin.loading("changes")}
          disabled={!dirty || saveDisabled}
        >
          {submitLabel}
        </ActionButton>
      </div>
    </div>
  );
}

export default function FormShell({
  children,
  onSubmit,
  action,
  submitLabel = "Save",
  discardLabel = "Discard",
  onDiscard,
  saveDisabled = false,
  hasChanges,
  className = "",
  barClassName = "",
  ...formProps
}: FormShellProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [touched, setTouched] = useState(false);
  const dirty = hasChanges ?? touched;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    if (!onSubmit) {
      setError(null);
      return;
    }
    event.preventDefault();
    if (busy) return;

    const form = formRef.current;
    if (!form) return;
    const formData = new FormData(form);

    setBusy(true);
    setError(null);
    try {
      await onSubmit(formData);
      setTouched(false);
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : messages.common.genericFailure()
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDiscard = () => {
    formRef.current?.reset();
    setTouched(false);
    setError(null);
    onDiscard?.();
  };

  return (
    <form
      {...formProps}
      ref={formRef}
      action={action}
      onSubmit={handleSubmit}
      onChange={() => {
        if (!touched) setTouched(true);
      }}
      onInput={() => {
        if (!touched) setTouched(true);
      }}
      className={className}
    >
      {error && <FormError message={error} className="mb-4" />}
      {children}
      <SaveBar
        dirty={dirty}
        busy={busy}
        saveDisabled={saveDisabled}
        submitLabel={submitLabel}
        discardLabel={discardLabel}
        onDiscard={handleDiscard}
        barClassName={barClassName}
      />
    </form>
  );
}
