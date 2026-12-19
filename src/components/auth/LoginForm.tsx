"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthField from "@/components/auth/AuthField";
import SocialAuth from "@/components/auth/SocialAuth";
import ActionButton from "@/components/feedback/ActionButton";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import { createClient } from "@/lib/supabase/client";
import { resolvePostLoginPath } from "@/server/actions/auth";
import { setDisplayCurrency } from "@/server/actions/currency";
import { getFirstName } from "@/lib/auth/format";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const LogIn = getIcon("LogIn");
const ArrowRight = getIcon("ArrowRight");

export default function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const errorParam = searchParams.get("error");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const disabledSignOutRef = useRef(false);

  useEffect(() => {
    if (errorParam !== "disabled" || disabledSignOutRef.current) return;
    disabledSignOutRef.current = true;
    const supabase = createClient();
    void supabase.auth.signOut();
  }, [errorParam]);

  const displayedError =
    error ?? (errorParam === "disabled" ? messages.auth.accountDisabled() : null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || submittingRef.current) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    setError(null);
    submittingRef.current = true;
    setPending(true);
    const toastHandle = toast.loading(messages.auth.loginLoading());

    try {
      const supabase = createClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({ email, password });

      if (signInError) {
        const failure = messages.auth.loginFailure();
        setError(failure);
        toastHandle.update(failure, { kind: "error" });
        return;
      }

      const resolved = await resolvePostLoginPath(rawNext);
      if (!resolved.ok) {
        if (resolved.error === messages.auth.accountDisabled()) {
          await supabase.auth.signOut();
        }
        setError(resolved.error);
        toastHandle.update(resolved.error, { kind: "error" });
        return;
      }

      if (resolved.data.preferredCurrency) {
        await setDisplayCurrency(resolved.data.preferredCurrency);
      }

      const meta = data.user?.user_metadata ?? {};
      const rawName =
        typeof meta.full_name === "string"
          ? meta.full_name
          : typeof meta.name === "string"
            ? meta.name
            : (data.user?.email ?? email);
      const firstName = getFirstName(rawName) || "there";

      toastHandle.update(messages.auth.loginSuccess(firstName), {
        kind: "success",
      });
      router.push(resolved.data.path);
      router.refresh();
    } catch {
      const failure = messages.auth.loginFailure();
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
          <LogIn size={18} />
        </span>
        <h2 className="font-sans text-xl font-bold text-auth-ink">
          Welcome back!
        </h2>
        <p className="text-sm text-auth-muted">
          Log in to manage your trips and bookings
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
        />
        <AuthField
          id="password"
          label="Password"
          icon="Lock"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
        />
      </div>

      <FormError message={displayedError} />

      <div className="flex items-center justify-end gap-4">
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-auth-forest hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <ActionButton
        type="submit"
        pending={pending}
        pendingLabel={messages.auth.loginLoading()}
        variant="auth"
        size="form"
        shape="rounded"
        icon={<ArrowRight size={16} />}
      >
        Log In
      </ActionButton>

      <SocialAuth />
    </form>
  );
}
