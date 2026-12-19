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
import { getFirstName } from "@/lib/auth/format";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const LogIn = getIcon("LogIn");
const ArrowRight = getIcon("ArrowRight");
const ShieldCheck = getIcon("ShieldCheck");

export default function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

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
      router.push("/");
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
          Login to access your admin dashboard
        </p>
      </div>

      <div className="flex flex-col gap-[var(--auth-field-gap)]">
        <AuthField
          id="email"
          label="Email Address"
          icon="Mail"
          type="email"
          placeholder="admin@example.com"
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

      <FormError message={error} />

      <div className="flex items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-sm text-auth-ink">
          <input
            type="checkbox"
            name="remember"
            defaultChecked
            className="h-4 w-4 accent-auth-forest"
          />
          Remember me
        </label>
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

      <p className="flex items-center justify-center gap-2 text-xs text-auth-muted">
        <ShieldCheck size={14} className="text-auth-forest" />
        Secure access. Only authorized personnel.
      </p>
    </form>
  );
}
