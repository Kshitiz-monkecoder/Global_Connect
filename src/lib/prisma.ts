import { PrismaClient } from "@prisma/client";
import { isDatabaseConfigured } from "@/lib/env";

export { isDatabaseConfigured };

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Prisma client for server-side data access. Created lazily so a missing
 * DATABASE_URL surfaces at query time (with a clear error) rather than
 * breaking the build. Reused across requests (and hot reloads in development).
 */
export function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }

  return globalForPrisma.prisma;
}
