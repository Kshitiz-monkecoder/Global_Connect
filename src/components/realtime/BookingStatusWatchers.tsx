"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/feedback/ToastProvider";
import { useRealtimeTable } from "@/lib/realtime/useRealtime";
import { messages } from "@/lib/messages";
import type { BookingView } from "@/types/booking";

const STATUS_LABELS: Record<BookingView["status"], string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

function isBookingStatus(value: unknown): value is BookingView["status"] {
  return (
    value === "PENDING" ||
    value === "CONFIRMED" ||
    value === "COMPLETED" ||
    value === "CANCELLED"
  );
}

interface BookingEventRow {
  id?: string;
  ref?: string;
  status?: string;
}

export function BookingLiveWatcher({
  userId,
  bookingRef,
  initialStatus,
}: {
  userId: string;
  bookingRef: string;
  initialStatus: BookingView["status"];
}) {
  const router = useRouter();
  const toast = useToast();
  const lastStatus = useRef<BookingView["status"]>(initialStatus);

  const bookingsState = useRealtimeTable<BookingEventRow>({
    table: "bookings",
    filter: `user_id=eq.${userId}`,
    events: ["UPDATE"],
    onEvent: (change) => {
      const row = change.new;
      if (row.ref !== bookingRef || !isBookingStatus(row.status)) return;
      if (row.status === lastStatus.current) return;
      lastStatus.current = row.status;
      toast.success(
        messages.realtime.bookingStatus(bookingRef, STATUS_LABELS[row.status])
      );
      router.refresh();
    },
  });

  const paymentsState = useRealtimeTable({
    table: "payments",
    events: ["INSERT", "UPDATE", "DELETE"],
    onEvent: () => {
      router.refresh();
    },
  });

  const offline =
    bookingsState.status === "offline" || paymentsState.status === "offline";

  useEffect(() => {
    if (!offline) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [offline, router]);

  return null;
}

export function AccountBookingsLiveWatcher({ userId }: { userId: string }) {
  const router = useRouter();
  const toast = useToast();
  const timer = useRef<number | null>(null);

  const scheduleRefresh = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      router.refresh();
    }, 400);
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

  const bookingsState = useRealtimeTable<BookingEventRow>({
    table: "bookings",
    filter: `user_id=eq.${userId}`,
    events: ["INSERT", "UPDATE"],
    onEvent: (change) => {
      const row = change.new;
      if (
        change.eventType === "UPDATE" &&
        row.ref &&
        isBookingStatus(row.status)
      ) {
        toast.info(
          messages.realtime.bookingStatus(row.ref, STATUS_LABELS[row.status])
        );
      }
      scheduleRefresh();
    },
  });

  const paymentsState = useRealtimeTable({
    table: "payments",
    events: ["INSERT", "UPDATE", "DELETE"],
    onEvent: scheduleRefresh,
  });

  const offline =
    bookingsState.status === "offline" || paymentsState.status === "offline";

  useEffect(() => {
    if (!offline) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") scheduleRefresh();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [offline, scheduleRefresh]);

  return null;
}
