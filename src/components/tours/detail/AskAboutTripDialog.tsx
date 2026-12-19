"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import Spinner from "@/components/ui/Spinner";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { createEnquiry } from "@/server/actions/enquiries";

const X = getIcon("X");
const Send = getIcon("Send");
const Check = getIcon("Check");

const inputClass = (invalid: boolean) =>
  `mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-body/70 focus:ring-2 focus:ring-tours-purple/40 ${
    invalid ? "border-red-300" : "border-line"
  }`;

export default function AskAboutTripDialog({
  tripId,
  tripTitle,
  triggerLabel = "Ask about this trip",
  triggerClassName = "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-cream",
}: {
  tripId: string;
  tripTitle?: string;
  triggerLabel?: string;
  triggerClassName?: string;
}) {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successRef, setSuccessRef] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const startedAtRef = useRef(0);
  const runningRef = useRef(false);

  const metaName = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  const defaultName =
    profile?.full_name ?? (typeof metaName === "string" ? metaName : "");
  const defaultEmail = user?.email ?? profile?.email ?? "";
  const defaultPhone = profile?.phone ?? "";

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    nameInputRef.current?.focus();
    return () => {
      previouslyFocused?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) {
        event.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, pending]);

  function openDialog() {
    setName(defaultName);
    setEmail(defaultEmail);
    setPhone(defaultPhone);
    setMessage("");
    setErrors({});
    setErrorMessage(null);
    setSuccessRef(null);
    startedAtRef.current = Date.now();
    if (honeypotRef.current) honeypotRef.current.value = "";
    setOpen(true);
  }

  function resetForm() {
    setName("");
    setEmail("");
    setPhone("");
    setMessage("");
    setErrors({});
    setErrorMessage(null);
    startedAtRef.current = Date.now();
    if (honeypotRef.current) honeypotRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || runningRef.current) return;

    runningRef.current = true;
    setPending(true);
    setErrorMessage(null);
    const handle = toast.loading(messages.enquiry.loading());

    try {
      const result = await createEnquiry({
        source: "TRIP",
        tripId,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        message: message.trim(),
        website: honeypotRef.current?.value ?? "",
        startedAt: startedAtRef.current,
      });

      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setErrorMessage(result.error);
        return;
      }

      handle.update(messages.enquiry.success(), { kind: "success" });
      setSuccessRef(result.data.ref);
      resetForm();
    } catch {
      const failure = messages.enquiry.failure();
      handle.update(failure, { kind: "error" });
      setErrorMessage(failure);
    } finally {
      runningRef.current = false;
      setPending(false);
    }
  }

  const modal =
    open && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => {
                if (!pending) setOpen(false);
              }}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ask-trip-title"
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="ask-trip-title"
                    className="font-display text-lg font-bold text-ink"
                  >
                    Ask about {tripTitle ?? "this trip"}
                  </h2>
                  <p className="mt-1 text-xs text-body">
                    Send us a question and our travel experts will reply within
                    one working day.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close enquiry dialog"
                  disabled={pending}
                  onClick={() => setOpen(false)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-body transition-colors hover:bg-cream hover:text-ink disabled:opacity-50"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-4">
                {successRef && (
                  <div
                    role="status"
                    className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Check size={14} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Message sent &mdash; Ref {successRef}
                      </p>
                      <p className="mt-0.5 text-xs text-body">
                        We&apos;ll reply within one working day.
                      </p>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  aria-busy={pending}
                  className="relative flex flex-col gap-4"
                >
                  <input
                    ref={honeypotRef}
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
                  />

                  <FormError message={errorMessage} />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="askTripName"
                        className="block text-sm font-semibold text-ink"
                      >
                        Name
                      </label>
                      <input
                        ref={nameInputRef}
                        id="askTripName"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        aria-invalid={errors.name ? true : undefined}
                        className={inputClass(Boolean(errors.name))}
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="askTripEmail"
                        className="block text-sm font-semibold text-ink"
                      >
                        Email
                      </label>
                      <input
                        id="askTripEmail"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        aria-invalid={errors.email ? true : undefined}
                        className={inputClass(Boolean(errors.email))}
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.email}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="askTripPhone"
                        className="block text-sm font-semibold text-ink"
                      >
                        Phone{" "}
                        <span className="font-normal text-body">(optional)</span>
                      </label>
                      <input
                        id="askTripPhone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+91 98765 43210 or +81 90 1234 5678"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        aria-invalid={errors.phone ? true : undefined}
                        className={inputClass(Boolean(errors.phone))}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="askTripMessage"
                        className="block text-sm font-semibold text-ink"
                      >
                        Message
                      </label>
                      <textarea
                        id="askTripMessage"
                        name="message"
                        rows={4}
                        maxLength={2000}
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        aria-invalid={errors.message ? true : undefined}
                        className={inputClass(Boolean(errors.message))}
                      />
                      {errors.message && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setOpen(false)}
                      className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-cream disabled:opacity-60"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={pending}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-tours-purple to-[#b23fc0] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {pending ? (
                        <>
                          <Spinner size={15} />
                          {messages.enquiry.loading()}
                        </>
                      ) : (
                        <>
                          Send enquiry
                          <Send size={14} />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className={triggerClassName}
      >
        {triggerLabel}
      </button>
      {modal}
    </>
  );
}
