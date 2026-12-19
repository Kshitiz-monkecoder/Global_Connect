"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import { messages } from "@/lib/messages";

export function useSignOut(options?: { redirectTo?: string }) {
  const { signOut: authSignOut } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const runningRef = useRef(false);
  const redirectTo = options?.redirectTo;

  const signOut = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setPending(true);

    const handle = toast.loading(messages.auth.logoutLoading());

    try {
      await authSignOut();
    } catch {
      // The local session is cleared even if the sign-out request fails.
    } finally {
      handle.update(messages.auth.logoutSuccess(), { kind: "success" });
      runningRef.current = false;
      setPending(false);
      if (redirectTo) {
        router.push(redirectTo);
        router.refresh();
      }
    }
  }, [authSignOut, redirectTo, router, toast]);

  return { signOut, pending };
}
