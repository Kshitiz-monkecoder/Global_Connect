"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/auth/AuthField";
import Spinner from "@/components/ui/Spinner";
import { getIcon } from "@/lib/icons";

const UserPlus = getIcon("UserPlus");
const ArrowRight = getIcon("ArrowRight");
const ShieldCheck = getIcon("ShieldCheck");

/** No auth backend yet — simulate the round trip, then land on the homepage. */
const DEMO_DELAY = 900;

export default function SignupForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    window.setTimeout(() => router.push("/"), DEMO_DELAY);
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
          id="fullName"
          label="Full Name"
          icon="UserRound"
          placeholder="Enter your full name"
          autoComplete="name"
        />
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

      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-auth-forest bg-white px-6 py-3.5 text-sm font-semibold text-auth-forest transition-colors hover:bg-auth-lime-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Creating account" : "Sign Up"}
        {pending ? <Spinner size={16} /> : <ArrowRight size={16} />}
      </button>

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
