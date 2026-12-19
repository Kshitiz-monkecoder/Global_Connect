"use client";

import { useRef, useState, type FormEvent } from "react";
import FormError from "@/components/feedback/FormError";
import ActionButton from "@/components/feedback/ActionButton";
import { useToast } from "@/components/feedback/ToastProvider";
import { passwordChangeSchema } from "@/lib/account/schemas";
import { parseInput } from "@/lib/action";
import { messages } from "@/lib/messages";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function PasswordForm() {
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || submittingRef.current) return;

    setErrorMessage(null);
    const parsed = parseInput(passwordChangeSchema, {
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrors(parsed.fieldErrors);
      setErrorMessage(parsed.error);
      toast.error(parsed.error);
      return;
    }

    if (!isSupabaseConfigured()) {
      const failure = messages.account.passwordFailure();
      setErrorMessage(failure);
      toast.error(failure);
      return;
    }

    submittingRef.current = true;
    setPending(true);
    setErrors({});
    const handle = toast.loading(messages.account.passwordLoading());

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });
      if (error) {
        const failure = messages.account.passwordFailure();
        setErrorMessage(failure);
        handle.update(failure, { kind: "error" });
        return;
      }
      handle.update(messages.account.passwordSuccess(), { kind: "success" });
      setPassword("");
      setConfirmPassword("");
    } catch {
      const failure = messages.account.passwordFailure();
      setErrorMessage(failure);
      handle.update(failure, { kind: "error" });
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="flex flex-col gap-4"
    >
      <FormError message={errorMessage} />

      <div>
        <label
          htmlFor="newPassword"
          className="block text-sm font-semibold text-ink"
        >
          New password
        </label>
        <input
          id="newPassword"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={errors.password ? true : undefined}
          aria-describedby="newPassword-hint"
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:ring-2 focus:ring-tours-purple/40 ${
            errors.password ? "border-red-300" : "border-line"
          }`}
        />
        {errors.password ? (
          <p className="mt-1 text-xs text-red-600">{errors.password}</p>
        ) : (
          <p id="newPassword-hint" className="mt-1 text-xs text-body">
            {messages.auth.passwordHint()}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="confirmPassword"
          className="block text-sm font-semibold text-ink"
        >
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          aria-invalid={errors.confirmPassword ? true : undefined}
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:ring-2 focus:ring-tours-purple/40 ${
            errors.confirmPassword ? "border-red-300" : "border-line"
          }`}
        />
        {errors.confirmPassword && (
          <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
        )}
      </div>

      <div className="pt-1">
        <ActionButton
          type="submit"
          pending={pending}
          pendingLabel={messages.account.passwordLoading()}
          variant="outline-dark"
          shape="rounded"
        >
          Update password
        </ActionButton>
      </div>
    </form>
  );
}
