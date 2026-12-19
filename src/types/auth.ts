import type { Currency } from "@/config/currency";

export type AppRole = "user" | "admin";

/** App-level profile stored in the Supabase `profiles` table. */
export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  provider: string | null;
  role: AppRole;
  is_active: boolean;
  preferred_currency: Currency | null;
}
