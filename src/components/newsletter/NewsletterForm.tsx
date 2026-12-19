"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/feedback/ToastProvider";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { subscribeNewsletter } from "@/server/actions/enquiries";

const Mail = getIcon("Mail");
const Send = getIcon("Send");

export default function NewsletterForm({
  variant = "light",
  className = "",
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const startedAtRef = useRef(0);
  const runningRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const dark = variant === "dark";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || runningRef.current) return;

    runningRef.current = true;
    setPending(true);
    setError(null);
    setStatus(null);
    const handle = toast.loading(messages.newsletter.loading());

    try {
      const result = await subscribeNewsletter({
        email: email.trim(),
        website: honeypotRef.current?.value ?? "",
        startedAt: startedAtRef.current,
      });

      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setError(result.fieldErrors?.email ?? result.error);
        return;
      }

      const message = result.data.alreadySubscribed
        ? messages.newsletter.alreadySubscribed()
        : messages.newsletter.success();
      handle.update(message, {
        kind: result.data.alreadySubscribed ? "info" : "success",
      });
      setStatus(message);
      setEmail("");
      startedAtRef.current = Date.now();
      if (honeypotRef.current) honeypotRef.current.value = "";
    } catch {
      const failure = messages.newsletter.failure();
      handle.update(failure, { kind: "error" });
      setError(failure);
    } finally {
      runningRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className={`relative ${className}`}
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
      <div className="flex items-center gap-2">
        <div
          className={`flex flex-1 items-center gap-2 rounded-lg border px-3 py-2.5 ${
            dark
              ? "border-white/20 bg-white/10"
              : "border-line bg-cream"
          }`}
        >
          <Mail
            size={15}
            className={dark ? "shrink-0 text-white/60" : "shrink-0 text-body"}
          />
          <input
            type="email"
            name="email"
            aria-label="Email address"
            placeholder="Enter your email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? true : undefined}
            className={`w-full bg-transparent text-sm outline-none ${
              dark
                ? "text-white placeholder:text-white/50"
                : "text-ink placeholder:text-body/70"
            }`}
          />
        </div>
        <button
          type="submit"
          aria-label="Subscribe"
          disabled={pending}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            dark
              ? "bg-brand-gold text-brand-dark hover:bg-brand-gold-dark"
              : "bg-brand-dark text-white hover:bg-brand-dark-2"
          }`}
        >
          {pending ? <Spinner size={16} /> : <Send size={16} />}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-500">
          {error}
        </p>
      )}
      {status && !error && (
        <p
          role="status"
          className={`mt-2 text-xs font-medium ${
            dark ? "text-brand-gold-light" : "text-emerald-700"
          }`}
        >
          {status}
        </p>
      )}
    </form>
  );
}
