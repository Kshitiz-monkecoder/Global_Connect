"use client";

import { useRef, useState } from "react";
import ActionButton from "@/components/feedback/ActionButton";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import { createClient } from "@/lib/supabase/client";
import { messages } from "@/lib/messages";
import { getIcon } from "@/lib/icons";

const Google = getIcon("Google");

interface SocialAuthProps {
  label?: string;
}

export default function SocialAuth({
  label = "Sign in with Google",
}: SocialAuthProps) {
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);

  const connect = async () => {
    if (pending || pendingRef.current) return;

    pendingRef.current = true;
    setError(null);
    setPending(true);
    const toastHandle = toast.loading(messages.auth.socialLoading());

    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });

      if (oauthError) {
        const failure = messages.auth.socialFailure();
        setError(failure);
        toastHandle.update(failure, { kind: "error" });
        pendingRef.current = false;
        setPending(false);
      }
      // On success the browser is redirected to Google, so there is nothing
      // else to do here.
    } catch {
      const failure = messages.auth.socialFailure();
      setError(failure);
      toastHandle.update(failure, { kind: "error" });
      pendingRef.current = false;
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

      <ActionButton
        type="button"
        onClick={() => void connect()}
        pending={pending}
        pendingLabel={messages.auth.socialLoading()}
        variant="social"
        size="social"
        shape="rounded"
        icon={<Google size={18} />}
        iconPosition="left"
        spinnerSize={18}
      >
        {label}
      </ActionButton>

      <FormError message={error} className="text-xs" />
    </div>
  );
}
