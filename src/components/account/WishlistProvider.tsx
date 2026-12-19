"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/components/auth/AuthProvider";

interface WishlistContextValue {
  isSaved: (tripId: string) => boolean;
  setSaved: (tripId: string, saved: boolean) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({
  initialIds,
  children,
}: {
  initialIds: string[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const loggedOut = !loading && !user;
  const initialKey = [...initialIds].sort().join("|");
  const [overrides, setOverrides] = useState<{
    key: string;
    values: Record<string, boolean>;
  }>(() => ({ key: initialKey, values: {} }));

  const isSaved = useCallback(
    (tripId: string) => {
      if (loggedOut) return false;
      if (
        overrides.key === initialKey &&
        Object.prototype.hasOwnProperty.call(overrides.values, tripId)
      ) {
        return overrides.values[tripId];
      }
      return initialIds.includes(tripId);
    },
    [loggedOut, initialIds, initialKey, overrides]
  );

  const setSaved = useCallback(
    (tripId: string, saved: boolean) => {
      setOverrides((previous) => {
        const values =
          previous.key === initialKey ? previous.values : {};
        return {
          key: initialKey,
          values: { ...values, [tripId]: saved },
        };
      });
    },
    [initialKey]
  );

  const value = useMemo(
    () => ({ isSaved, setSaved }),
    [isSaved, setSaved]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
