import "server-only";
import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";

export interface AuditEntry {
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  meta?: Record<string, unknown>;
}

/**
 * Records who changed what. Every admin mutation should call this (pass the
 * transaction client when the mutation runs inside `prisma.$transaction`).
 */
export async function writeAudit(
  entry: AuditEntry,
  client?: Prisma.TransactionClient
): Promise<void> {
  const db = client ?? getPrisma();
  await db.auditLog.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      meta: (entry.meta ?? {}) as Prisma.InputJsonValue,
    },
  });
}
