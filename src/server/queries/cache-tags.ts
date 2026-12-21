/**
 * Cache tags for `unstable_cache`-backed query results. Mutating server
 * actions call `revalidateTag(...)` with these to refresh the public site.
 */
import { revalidateTag } from "next/cache";

export const CATALOG_TAG = "catalog";
export const SITE_SETTINGS_TAG = "site-settings";

/** Seconds before cached public read data refreshes even without a mutation. */
export const CATALOG_REVALIDATE_SECONDS = 300;

/** Mark cached trip/country/offer/faq reads stale (refreshed on next visit). */
export function revalidateCatalog(): void {
  revalidateTag(CATALOG_TAG, "max");
}

/** Mark cached site settings (navbar/footer/hero) stale. */
export function revalidateSiteSettings(): void {
  revalidateTag(SITE_SETTINGS_TAG, "max");
}
