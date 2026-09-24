import { createBrowserClient } from "@supabase/ssr";
import { requireSupabaseConfig } from "@/lib/supabase/env";

/** Browser-side Supabase client, created lazily so a missing env config only
 * surfaces when an auth action is actually attempted. */
export function createClient() {
  const { url, key } = requireSupabaseConfig();
  return createBrowserClient(url, key);
}
