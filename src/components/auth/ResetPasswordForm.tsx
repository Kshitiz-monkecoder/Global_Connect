"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AuthField from "@/components/auth/AuthField";
import ActionButton from "@/components/feedback/ActionButton";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import { createClient } from "@/lib/supabase/client";
import { parseInput } from "@/lib/action";
import { resetPasswordSchema } from "@/lib/auth/schemas";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const Lock = getIcon("Lock");
const ArrowRight = getIcon("ArrowRight");

export default function ResetPasswordForm() {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const submittingRef = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || submittingRef.current) return;

    const formData = new FormData(event.currentTarget);
    const parsed = parseInput(resetPasswordSchema, {
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });

    setError(null);

    if (!parsed.success) {
      setFieldErrors(parsed.fieldErrors);
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setPending(true);
    const toastHandle = toast.loading(messages.auth.resetLoading());

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (updateError) {
        const failure = messages.auth.resetFailure();
        setError(failure);
        toastHandle.update(failure, { kind: "error" });
        return;
      }

      toastHandle.update(messages.auth.resetSuccess(), { kind: "success" });
      router.push("/");
      router.refresh();
    } catch {
      const failure = messages.auth.resetFailure();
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
          <Lock size={18} />
        </span>
        <h2 className="font-sans text-xl font-bold text-auth-ink">
          Set a new password
        </h2>
        <p className="text-sm text-auth-muted">
          Choose a new password for your account.
        </p>
      </div>

      <div className="flex flex-col gap-[var(--auth-field-gap)]">
        <AuthField
          id="password"
          label="New Password"
          icon="Lock"
          type="password"
          placeholder="Enter a new password"
          autoComplete="new-password"
          hint={messages.auth.passwordHint()}
          error={fieldErrors.password}
        />
        <AuthField
          id="confirmPassword"
          label="Confirm Password"
          icon="Lock"
          type="password"
          placeholder="Confirm your new password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
        />
      </div>

      <FormError message={error} />

      <ActionButton
        type="submit"
        pending={pending}
        pendingLabel={messages.auth.resetLoading()}
        variant="auth"
        size="form"
        shape="rounded"
        icon={<ArrowRight size={16} />}
      >
        Update password
      </ActionButton>
    </form>
  );
}
