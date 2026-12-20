"use client";

import { useEffect, useRef, useState } from "react";
import type {
  RealtimeChannel,
  SupabaseClient,
} from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type RealtimeStatus = "connecting" | "live" | "offline";
export type RealtimeEventName = "INSERT" | "UPDATE" | "DELETE";
export type RealtimeEvent = RealtimeEventName | "*";

export interface RealtimeChange<T = Record<string, unknown>> {
  eventType: RealtimeEventName;
  new: T;
  old: Partial<T>;
  table: string;
}

export interface UseRealtimeTableOptions<T = Record<string, unknown>> {
  table: string;
  filter?: string;
  events?: RealtimeEvent[];
  onEvent: (change: RealtimeChange<T>) => void;
  enabled?: boolean;
}

export interface RealtimeTableState {
  status: RealtimeStatus;
  connected: boolean;
}

type ChangeListener = (change: RealtimeChange<Record<string, unknown>>) => void;
type StateListener = (state: RealtimeStatus) => void;

interface ChannelEntry {
  key: string;
  table: string;
  filter?: string;
  listeners: Set<ChangeListener>;
  stateListeners: Set<StateListener>;
  state: RealtimeStatus;
  channel: RealtimeChannel | null;
  attempt: number;
  reconnectTimer: number | null;
}

const entries = new Map<string, ChannelEntry>();
const RECONNECT_MS = 3000;
let sharedClient: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  try {
    if (!sharedClient) sharedClient = createClient();
    return sharedClient;
  } catch {
    return null;
  }
}

export function realtimeChannelKey(table: string, filter?: string): string {
  return `${table}::${filter ?? "*"}`;
}

function notifyState(entry: ChannelEntry, state: RealtimeStatus, force = false) {
  if (!force && entry.state === state) return;
  entry.state = state;
  entry.stateListeners.forEach((listener) => listener(state));
}

function scheduleReconnect(entry: ChannelEntry) {
  if (entry.reconnectTimer !== null) return;
  if (entry.listeners.size === 0) return;
  entry.reconnectTimer = window.setTimeout(() => {
    entry.reconnectTimer = null;
    if (entry.listeners.size === 0) return;
    const supabase = getClient();
    if (entry.channel && supabase) {
      void supabase.removeChannel(entry.channel);
    }
    entry.channel = null;
    connectEntry(entry);
  }, RECONNECT_MS);
}

function connectEntry(entry: ChannelEntry) {
  const supabase = getClient();
  if (!supabase) {
    notifyState(entry, "offline", true);
    return;
  }

  entry.attempt += 1;
  notifyState(entry, "connecting", true);

  const channel = supabase
    .channel(`realtime:${entry.key}:${entry.attempt}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: entry.table,
        ...(entry.filter ? { filter: entry.filter } : {}),
      },
      (payload) => {
        if (entry.channel !== channel) return;
        const change: RealtimeChange<Record<string, unknown>> = {
          eventType: payload.eventType as RealtimeEventName,
          new: (payload.new ?? {}) as Record<string, unknown>,
          old: (payload.old ?? {}) as Record<string, unknown>,
          table: entry.table,
        };
        entry.listeners.forEach((listener) => listener(change));
      }
    )
    .subscribe((status) => {
      if (entry.channel !== channel) return;
      if (status === "SUBSCRIBED") {
        notifyState(entry, "live");
      } else if (
        status === "CHANNEL_ERROR" ||
        status === "TIMED_OUT" ||
        status === "CLOSED"
      ) {
        notifyState(entry, "offline");
        scheduleReconnect(entry);
      } else {
        notifyState(entry, "connecting");
      }
    });

  entry.channel = channel;
}

function ensureEntry(table: string, filter?: string): ChannelEntry {
  const key = realtimeChannelKey(table, filter);
  const existing = entries.get(key);
  if (existing) return existing;

  const entry: ChannelEntry = {
    key,
    table,
    filter,
    listeners: new Set(),
    stateListeners: new Set(),
    state: "connecting",
    channel: null,
    attempt: 0,
    reconnectTimer: null,
  };
  entries.set(key, entry);
  connectEntry(entry);
  return entry;
}

function releaseEntry(entry: ChannelEntry) {
  if (entry.listeners.size > 0) return;
  const current = entries.get(entry.key);
  if (current === entry) entries.delete(entry.key);
  if (entry.reconnectTimer !== null) {
    window.clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = null;
  }
  const supabase = getClient();
  if (supabase && entry.channel) {
    void supabase.removeChannel(entry.channel);
  }
  entry.channel = null;
}

/**
 * Subscribes to Postgres Changes for one table+filter. All hooks sharing the
 * same table+filter share a single Supabase channel and ref-count its
 * lifecycle. Reconnect attempts and cleanup happen automatically.
 */
export function useRealtimeTable<T = Record<string, unknown>>({
  table,
  filter,
  events = ["*"],
  onEvent,
  enabled = true,
}: UseRealtimeTableOptions<T>): RealtimeTableState {
  const [status, setStatus] = useState<RealtimeStatus>(() =>
    isSupabaseConfigured() ? "connecting" : "offline"
  );
  const onEventRef = useRef(onEvent);
  const eventsKey = events.join(",");

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled) return;

    const entry = ensureEntry(table, filter);
    const allowed = eventsKey.split(",");
    let active = true;

    const listener: ChangeListener = (change) => {
      if (!allowed.includes("*") && !allowed.includes(change.eventType)) {
        return;
      }
      onEventRef.current(change as RealtimeChange<T>);
    };

    const stateListener: StateListener = (nextState) => {
      if (active) setStatus(nextState);
    };

    entry.listeners.add(listener);
    entry.stateListeners.add(stateListener);

    if (entry.state !== "connecting") {
      queueMicrotask(() => {
        if (active) setStatus(entry.state);
      });
    }

    return () => {
      active = false;
      entry.listeners.delete(listener);
      entry.stateListeners.delete(stateListener);
      releaseEntry(entry);
    };
  }, [table, filter, eventsKey, enabled]);

  return { status, connected: status === "live" };
}
