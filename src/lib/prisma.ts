import { PrismaClient } from "@prisma/client";
import { isDatabaseConfigured } from "@/lib/env";

export { isDatabaseConfigured };

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveDatasourceUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;

  try {
    const url = new URL(raw);
    if (
      url.hostname.endsWith(".pooler.supabase.com") &&
      url.port === "6543"
    ) {
      if (!url.searchParams.has("pgbouncer")) {
        url.searchParams.set("pgbouncer", "true");
      }
      if (!url.searchParams.has("connection_limit")) {
        url.searchParams.set("connection_limit", "1");
      }
      return url.toString();
    }
    return raw;
  } catch {
    return raw;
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
