"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/feedback/ToastProvider";
import type { ActionResult } from "@/lib/action";
import { messages } from "@/lib/messages";

export interface UseServerActionOptions<TData> {
  loading: string;
  success: string | ((data: TData) => string);
  onSuccess?: (data: TData) => void;
}

export function useServerAction<TData, TArgs extends unknown[]>(
  action: (...args: TArgs) => Promise<ActionResult<TData>>,
  options: UseServerActionOptions<TData>
) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const runningRef = useRef(false);
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const run = useCallback(
    (...args: TArgs) => {
      if (runningRef.current) return;
      runningRef.current = true;
      setErrors({});

      const currentOptions = optionsRef.current;
      const handle = toast.loading(currentOptions.loading);

      startTransition(async () => {
        try {
          const result = await action(...args);
          const latestOptions = optionsRef.current;

          if (result.ok) {
            const successMessage =
              typeof latestOptions.success === "function"
                ? latestOptions.success(result.data)
                : latestOptions.success;
            handle.update(successMessage, { kind: "success" });
            setErrors({});
            latestOptions.onSuccess?.(result.data);
            router.refresh();
          } else {
            handle.update(result.error, { kind: "error" });
            setErrors(result.fieldErrors ?? {});
          }
        } catch {
          handle.update(messages.common.genericFailure(), { kind: "error" });
        } finally {
          runningRef.current = false;
        }
      });
    },
    [action, router, toast]
  );

  return { run, pending, errors };
}
