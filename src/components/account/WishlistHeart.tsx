"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useWishlist } from "@/components/account/WishlistProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { toggleWishlist } from "@/server/actions/account";

const Heart = getIcon("Heart");

export default function WishlistHeart({
  tripId,
  className = "",
  iconSize = 15,
  variant = "card",
}: {
  tripId: string;
  className?: string;
  iconSize?: number;
  variant?: "card" | "hero";
}) {
  const { user, loading } = useAuth();
  const { isSaved, setSaved } = useWishlist();
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const saved = isSaved(tripId);
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(
    saved,
    (_state: boolean, next: boolean) => next
  );

  const baseClass =
    variant === "hero"
      ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white"
      : "flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-white";

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (loading || pending) return;

    if (!user) {
      const next =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/";
      toast.info(messages.wishlist.loginRequired(), {
        action: {
          label: "Log in",
          href: `/login?next=${encodeURIComponent(next)}`,
        },
      });
      return;
    }

    const nextSaved = !optimisticSaved;
    startTransition(async () => {
      setOptimisticSaved(nextSaved);
      const result = await toggleWishlist(tripId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSaved(tripId, result.data.saved);
      toast.success(
        result.data.saved
          ? messages.wishlist.saved()
          : messages.wishlist.removed()
      );
      if (
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/account/wishlist")
      ) {
        router.refresh();
      }
    });
  }

  return (
    <button
      type="button"
      aria-label={optimisticSaved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={optimisticSaved}
      disabled={pending}
      onClick={handleClick}
      className={`${baseClass} ${className}`}
    >
      <Heart
        size={iconSize}
        className={
          optimisticSaved
            ? "fill-brand-gold-dark text-brand-gold-dark"
            : "text-ink"
        }
      />
    </button>
  );
}
