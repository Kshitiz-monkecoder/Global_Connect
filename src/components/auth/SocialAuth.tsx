"use client";

import { useState } from "react";
import Spinner from "@/components/ui/Spinner";
import { createClient } from "@/lib/supabase/client";
import { getIcon } from "@/lib/icons";

const Google = getIcon("Google");

interface SocialAuthProps {
  label?: string;
}

export default function SocialAuth({
  label = "Sign in with Google",
}: SocialAuthProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    if (pending) return;
    setError(null);
    setPending(true);

    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });

      if (oauthError) {
        setError(oauthError.message);
        setPending(false);
      }
      // On success the browser is redirected to Google, so there is nothing
      // else to do here.
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to continue with Google."
      );
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-auth-line" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-auth-faint">
          Or continue with
        </span>
        <span className="h-px flex-1 bg-auth-line" />
      </div>

      <button
        type="button"
        onClick={connect}
        disabled={pending}
        className="flex items-center justify-center gap-3 rounded-xl border border-auth-line bg-white px-4 py-2.5 text-sm font-medium text-auth-ink transition-colors hover:bg-auth-line/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? <Spinner size={18} /> : <Google size={18} />}
        {pending ? "Connecting" : label}
      </button>

      {error && (
        <p className="text-center text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
