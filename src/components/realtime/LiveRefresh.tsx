"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useRealtimeTable } from "@/lib/realtime/useRealtime";

export interface LiveRefreshTable {
  table: string;
  filter?: string;
}

const POLL_INTERVAL_MS = 30_000;
const REFRESH_DEBOUNCE_MS = 400;

/** Debounced router.refresh() on realtime events, with 30s polling fallback. */
export default function LiveRefresh({ tables }: { tables: LiveRefreshTable[] }) {
  const router = useRouter();
  const timer = useRef<number | null>(null);

  const refresh = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      router.refresh();
    }, REFRESH_DEBOUNCE_MS);
  }, [router]);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    },
    []
  );

  return (
    <>
      {tables.map((spec) => (
        <RealtimeTableWatcher
          key={`${spec.table}:${spec.filter ?? "*"}`}
          table={spec.table}
          filter={spec.filter}
          onEvent={refresh}
        />
      ))}
    </>
  );
}

function RealtimeTableWatcher({
  table,
  filter,
  onEvent,
}: {
  table: string;
  filter?: string;
  onEvent: () => void;
}) {
  const { status } = useRealtimeTable({ table, filter, onEvent });

  useEffect(() => {
    if (status !== "offline") return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") onEvent();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [status, onEvent]);

  return null;
}
