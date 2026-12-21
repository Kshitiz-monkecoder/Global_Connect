"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { AppRole, Profile } from "@/types/auth";

/**
 * Loaded on demand so the Supabase SDK stays out of the shared layout bundle
 * that every public page downloads before hydration.
 */
async function getSupabaseClient() {
  const { createClient } = await import("@/lib/supabase/client");
  return createClient();
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  role: AppRole;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Fallback profile built from auth metadata when the profiles row is absent
 * (e.g. before the SQL schema has been run). */
function profileFromUser(user: User): Profile {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? null,
    full_name: (meta.full_name as string) ?? (meta.name as string) ?? null,
    avatar_url: (meta.avatar_url as string) ?? null,
    phone: (meta.phone as string) ?? null,
    provider: (user.app_metadata?.provider as string) ?? null,
    role: "user",
    is_active: true,
    preferred_currency: null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    // Nothing to subscribe to when Supabase isn't configured — render as
    // signed out (loading already started as false).
    if (!isSupabaseConfigured()) return;

    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    const boot = async () => {
      let supabase;
      try {
        supabase = await getSupabaseClient();
      } catch {
        if (active) setLoading(false);
        return;
      }
      if (!active) return;

      const loadProfile = async (current: User | null) => {
        if (!current) {
          if (active) setProfile(null);
          return;
        }

        const fallback = profileFromUser(current);
        const { data } = await supabase
          .from("profiles")
          .select(
            "id, email, full_name, avatar_url, phone, provider, role, is_active, preferred_currency"
          )
          .eq("id", current.id)
          .maybeSingle();

        if (!active) return;

        const profile = (data as Profile | null) ?? fallback;
        if (profile.is_active === false) {
          await supabase.auth.signOut();
          if (active) {
            setUser(null);
            setProfile(null);
          }
          return;
        }

        setProfile(profile);
      };

      const { data: listener } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          setUser(session?.user ?? null);
          void loadProfile(session?.user ?? null);
        }
      );
      subscription = listener.subscription;

      const { data } = await supabase.auth.getSession();
      if (!active) return;
      setUser(data.session?.user ?? null);
      setLoading(false);
      void loadProfile(data.session?.user ?? null);
    };

    void boot();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      const supabase = await getSupabaseClient();
      await supabase.auth.signOut();
    } finally {
      setUser(null);
      setProfile(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, profile, role: profile?.role ?? "user", loading, signOut }),
    [user, profile, loading, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
