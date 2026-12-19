"use client";

import { useRef, useState, type FormEvent } from "react";
import AuthField from "@/components/auth/AuthField";
import ActionButton from "@/components/feedback/ActionButton";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import { createClient } from "@/lib/supabase/client";
import { parseInput } from "@/lib/action";
import { forgotPasswordSchema } from "@/lib/auth/schemas";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const Mail = getIcon("Mail");
const ArrowRight = getIcon("ArrowRight");

export default function ForgotPasswordForm() {
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const submittingRef = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || submittingRef.current) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const parsed = parseInput(forgotPasswordSchema, { email });

    setError(null);
    setMessage(null);

    if (!parsed.success) {
      setFieldErrors(parsed.fieldErrors);
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setPending(true);
    const toastHandle = toast.loading(messages.auth.forgotLoading());

    try {
      const supabase = createClient();
      const siteUrl = (
        process.env.NEXT_PUBLIC_SITE_URL?.trim() || window.location.origin
      ).replace(/\/$/, "");
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        parsed.data.email,
        {
          redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) {
        const failure = messages.auth.forgotFailure();
        setError(failure);
        toastHandle.update(failure, { kind: "error" });
        return;
      }

      const success = messages.auth.forgotSuccess(parsed.data.email);
      setMessage(success);
      toastHandle.update(success, { kind: "success" });
    } catch {
      const failure = messages.auth.forgotFailure();
      setError(failure);
      toastHandle.update(failure, { kind: "error" });
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={pending}
      className="flex flex-col gap-[var(--auth-block-gap)]"
    >
      <div className="flex flex-col items-center gap-2.5 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-auth-lime-soft text-auth-forest">
          <Mail size={18} />
        </span>
        <h2 className="font-sans text-xl font-bold text-auth-ink">
          Forgot your password?
        </h2>
        <p className="text-sm text-auth-muted">
          Enter your email and we&apos;ll send you a reset link.
        </p>
      </div>

      <div className="flex flex-col gap-[var(--auth-field-gap)]">
        <AuthField
          id="email"
          label="Email Address"
          icon="Mail"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={fieldErrors.email}
        />
      </div>

      <FormError message={error} />

      <ActionButton
        type="submit"
        pending={pending}
        pendingLabel={messages.auth.forgotLoading()}
        variant="auth"
        size="form"
        shape="rounded"
        icon={<ArrowRight size={16} />}
      >
        Send reset link
      </ActionButton>

      {message && (
        <p
          role="status"
          className="rounded-xl border border-auth-lime bg-auth-lime-soft px-4 py-2.5 text-sm text-auth-forest"
        >
          {message}
        </p>
      )}
    </form>
  );
}
