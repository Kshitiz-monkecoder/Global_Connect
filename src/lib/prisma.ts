import { PrismaClient } from "@prisma/client";
import { isDatabaseConfigured } from "@/lib/env";

export { isDatabaseConfigured };

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const DEFAULT_CONNECTION_LIMIT = "5";
const DEFAULT_POOL_TIMEOUT = "30";

/**
 * Normalizes Supabase transaction-pooler URLs for Prisma.
 *
 * Prisma needs `pgbouncer=true` with the port-6543 pooler. A connection limit
 * of 1 (previously forced here) makes parallel queries in a single serverless
 * request wait in a single-connection queue and hit the pool timeout, so we
 * allow several connections per instance and a longer pool wait.
 */
export function resolveDatasourceUrl(
  rawUrl: string | undefined = process.env.DATABASE_URL
): string | undefined {
  if (!rawUrl) return undefined;

  const configuredLimit =
    process.env.PRISMA_CONNECTION_LIMIT?.trim() || DEFAULT_CONNECTION_LIMIT;
  const configuredTimeout =
    process.env.PRISMA_POOL_TIMEOUT?.trim() || DEFAULT_POOL_TIMEOUT;

  try {
    const url = new URL(rawUrl);
    if (
      url.hostname.endsWith(".pooler.supabase.com") &&
      url.port === "6543"
    ) {
      if (!url.searchParams.has("pgbouncer")) {
        url.searchParams.set("pgbouncer", "true");
      }
      const currentLimit = url.searchParams.get("connection_limit");
      if (!currentLimit || currentLimit === "1") {
        url.searchParams.set("connection_limit", configuredLimit);
      }
      if (!url.searchParams.has("pool_timeout")) {
        url.searchParams.set("pool_timeout", configuredTimeout);
      }
      return url.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

/**
 * Prisma client for server-side data access. Created lazily so a missing
 * DATABASE_URL surfaces at query time (with a clear error) rather than
 * breaking the build. Reused across requests (and hot reloads in development).
 */
export function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      datasourceUrl: resolveDatasourceUrl(),
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }

  return globalForPrisma.prisma;
}
