import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalUrl = z.preprocess(
  emptyToUndefined,
  z.string().url("must be a valid URL").optional()
);

const optionalNonEmpty = z.preprocess(
  emptyToUndefined,
  z.string().min(1, "must not be empty").optional()
);

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalNonEmpty,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmpty,
  NEXT_PUBLIC_SITE_URL: optionalUrl,
});

export const serverEnvSchema = z.object({
  DATABASE_URL: optionalNonEmpty,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmpty,
  RESEND_API_KEY: optionalNonEmpty,
  EMAIL_FROM: optionalNonEmpty,
});

export interface PublicEnv {
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
  supabaseAnonKey: string | null;
  supabaseKey: string | null;
  siteUrl: string | null;
}

export interface ServerEnv {
  databaseUrl: string | null;
  supabaseServiceRoleKey: string | null;
  resendApiKey: string | null;
  emailFrom: string | null;
}

export function getPublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });

  const data = parsed.success ? parsed.data : {};

  return {
    supabaseUrl: data.NEXT_PUBLIC_SUPABASE_URL ?? null,
    supabasePublishableKey:
      data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? null,
    supabaseAnonKey: data.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? null,
    supabaseKey:
      data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      data.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      null,
    siteUrl: data.NEXT_PUBLIC_SITE_URL ?? null,
  };
}

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
  });

  const data = parsed.success ? parsed.data : {};

  return {
    databaseUrl: data.DATABASE_URL ?? null,
    supabaseServiceRoleKey: data.SUPABASE_SERVICE_ROLE_KEY ?? null,
    resendApiKey: data.RESEND_API_KEY ?? null,
    emailFrom: data.EMAIL_FROM ?? null,
  };
}

export function isSupabaseConfigured(): boolean {
  const env = getPublicEnv();
  return Boolean(env.supabaseUrl && env.supabaseKey);
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getServerEnv().databaseUrl);
}

/** Names of required but missing/invalid environment variables (never values). */
export function getMissingEnv(): string[] {
  const publicEnv = getPublicEnv();
  const serverEnv = getServerEnv();
  const missing: string[] = [];

  if (!publicEnv.supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!publicEnv.supabaseKey) {
    missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }
  if (!publicEnv.siteUrl) missing.push("NEXT_PUBLIC_SITE_URL");
  if (!serverEnv.databaseUrl) missing.push("DATABASE_URL");
  if (!serverEnv.supabaseServiceRoleKey) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }

  return missing;
}
