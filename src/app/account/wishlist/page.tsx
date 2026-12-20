import type { Metadata } from "next";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/feedback/EmptyState";
import PackageCard from "@/components/travel/PackageCard";
import { requireUser } from "@/lib/auth/guards";
import { getDisplayCurrency } from "@/lib/currency";
import { getUserWishlist } from "@/server/queries/account";

export const metadata: Metadata = {
  title: "Wishlist | MGR Global Connect",
  description: "Trips you have saved for later.",
};

export default async function AccountWishlistPage() {
  const user = await requireUser();
  const currency = await getDisplayCurrency();
  const trips = await getUserWishlist(user.id, currency);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
          Wishlist
        </h1>
        <p className="mt-1.5 text-sm text-body">
          Saved trips stay here across visits. Tap the heart to remove one.
        </p>
      </div>

      {trips.length === 0 ? (
        <EmptyState
          icon="Heart"
          title="Your wishlist is empty"
          body="Save trips you love and find them here later."
          action={
            <Button href="/tours" variant="gold" shape="pill">
              Explore trips
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {trips.map((trip) => (
            <PackageCard key={trip.id} trip={trip} />
          ))}
        </div>
      )}
    </div>
  );
}
