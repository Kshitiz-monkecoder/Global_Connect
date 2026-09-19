"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/ui/Spinner";
import { getIcon } from "@/lib/icons";

const providers = [
  { id: "google", label: "Continue with Google", icon: "Google" },
  { id: "microsoft", label: "Continue with Microsoft", icon: "Microsoft" },
];

/** No auth backend yet — simulate the round trip, then land on the homepage. */
const DEMO_DELAY = 900;

export default function SocialAuth() {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const connect = (id: string) => {
    if (pendingId) return;
    setPendingId(id);
    window.setTimeout(() => router.push("/"), DEMO_DELAY);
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

      <div className="flex flex-col gap-2.5">
        {providers.map((provider) => {
          const Icon = getIcon(provider.icon);
          const pending = pendingId === provider.id;
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => connect(provider.id)}
              disabled={pendingId !== null}
              className="flex items-center justify-center gap-3 rounded-xl border border-auth-line bg-white px-4 py-2.5 text-sm font-medium text-auth-ink transition-colors hover:bg-auth-line/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? <Spinner size={18} /> : <Icon size={18} />}
              {pending ? "Connecting" : provider.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
