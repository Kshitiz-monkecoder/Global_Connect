"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/auth/AuthField";
import SocialAuth from "@/components/auth/SocialAuth";
import Spinner from "@/components/ui/Spinner";
import { createClient } from "@/lib/supabase/client";
import { getIcon } from "@/lib/icons";

const LogIn = getIcon("LogIn");
const ArrowRight = getIcon("ArrowRight");
const ShieldCheck = getIcon("ShieldCheck");

export default function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const formData = new FormData(event.currentTarget);
    setError(null);
    setPending(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
      });

      if (signInError) {
        setError(signInError.message);
        setPending(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to log in.");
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

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600"
        >
          {error}
        </p>
      )}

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

      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-xl bg-auth-forest px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-auth-forest-dark disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? "Logging in" : "Log In"}
        {pending ? <Spinner size={16} /> : <ArrowRight size={16} />}
      </button>

      <SocialAuth />

      <p className="flex items-center justify-center gap-2 text-xs text-auth-muted">
        <ShieldCheck size={14} className="text-auth-forest" />
        Secure access. Only authorized personnel.
      </p>
    </form>
  );
}
