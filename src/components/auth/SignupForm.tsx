"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/auth/AuthField";
import SocialAuth from "@/components/auth/SocialAuth";
import ActionButton from "@/components/feedback/ActionButton";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import { createClient } from "@/lib/supabase/client";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const UserPlus = getIcon("UserPlus");
const ArrowRight = getIcon("ArrowRight");
const ShieldCheck = getIcon("ShieldCheck");

export default function SignupForm() {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || submittingRef.current) return;

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    setError(null);
    setMessage(null);

    if (password !== confirmPassword) {
      setError(messages.auth.passwordMismatch());
      return;
    }

    submittingRef.current = true;
    setPending(true);
    const toastHandle = toast.loading(messages.auth.signupLoading());

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        const failure = messages.auth.signupFailure();
        setError(failure);
        toastHandle.update(failure, { kind: "error" });
        return;
      }

      const success = messages.auth.signupSuccess();
      setMessage(success);
      toastHandle.update(success, { kind: "success" });

      // When email confirmation is enabled Supabase returns no session until
      // the user clicks the link in their inbox.
      if (data.session) {
        router.push("/");
        router.refresh();
      }
    } catch {
      const failure = messages.auth.signupFailure();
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
          <UserPlus size={18} />
        </span>
        <h2 className="font-sans text-xl font-bold text-auth-ink">
          Create your account
        </h2>
        <p className="text-sm text-auth-muted">
          Fill in the details to get started
        </p>
      </div>

      <div className="flex flex-col gap-[var(--auth-field-gap)]">
        <AuthField
          id="email"
          label="Email Address"
          icon="Mail"
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
        />
        <AuthField
          id="password"
          label="Password"
          icon="Lock"
          type="password"
          placeholder="Create a password"
          autoComplete="new-password"
        />
        <AuthField
          id="confirmPassword"
          label="Confirm Password"
          icon="Lock"
          type="password"
          placeholder="Confirm your password"
          autoComplete="new-password"
        />
      </div>

      <FormError message={error} />

      <ActionButton
        type="submit"
        pending={pending}
        pendingLabel={messages.auth.signupLoading()}
        variant="auth-outline"
        size="form"
        shape="rounded"
        icon={<ArrowRight size={16} />}
      >
        Sign Up
      </ActionButton>

      <SocialAuth label="Sign up with Google" />

      {message && (
        <p
          role="status"
          className="rounded-xl border border-auth-lime bg-auth-lime-soft px-4 py-2.5 text-sm text-auth-forest"
        >
          {message}
        </p>
      )}

      <p className="text-center text-xs leading-relaxed text-auth-muted">
        By creating an account, you agree to our{" "}
        <Link
          href="/terms"
          className="font-medium text-auth-forest hover:underline"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="font-medium text-auth-forest hover:underline"
        >
          Privacy Policy
        </Link>
      </p>

      <p className="flex items-center justify-center gap-2 text-xs text-auth-muted">
        <ShieldCheck size={14} className="text-auth-forest" />
        Secure access. Only authorized personnel.
      </p>
    </form>
  );
}
