"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/auth/AuthField";
import SocialAuth from "@/components/auth/SocialAuth";
import Spinner from "@/components/ui/Spinner";
import { createClient } from "@/lib/supabase/client";
import { getIcon } from "@/lib/icons";

const UserPlus = getIcon("UserPlus");
const ArrowRight = getIcon("ArrowRight");
const ShieldCheck = getIcon("ShieldCheck");

export default function SignupForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    setError(null);
    setMessage(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setPending(true);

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
        setError(signUpError.message);
        setPending(false);
        return;
      }

      // When email confirmation is enabled Supabase returns no session until
      // the user clicks the link in their inbox.
      if (data.session) {
        router.push("/");
        router.refresh();
        return;
      }

      setMessage(
        "Account created. Check your email to confirm your address, then log in."
      );
      setPending(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create your account."
      );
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

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-auth-forest bg-white px-6 py-3.5 text-sm font-semibold text-auth-forest transition-colors hover:bg-auth-lime-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Creating account" : "Sign Up"}
        {pending ? <Spinner size={16} /> : <ArrowRight size={16} />}
      </button>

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
