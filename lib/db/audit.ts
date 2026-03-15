/**
 * Servicio de audit log (maestro).
 * Usado por middleware o por servicios para registrar acciones (ACID dentro de tx).
 */

import type { Prisma } from "@/generated/client";
import type { PrismaTransaction } from "./transaction";

export type CreateAuditLogInput = {
  action: string;
  entityType: string;
  entityId?: string | null;
  userId?: string | null;
  /** Estado anterior (UPDATE, DELETE, SOFT_DELETE) */
  oldValues?: Prisma.InputJsonValue;
  /** Estado nuevo (CREATE, UPDATE) */
  newValues?: Prisma.InputJsonValue;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
  userAgent?: string | null;
};

export async function createAuditLog(
  tx: PrismaTransaction,
  input: CreateAuditLogInput
): Promise<{ id: string }> {
  const row = await tx.prismaCoreAuditLog.create({
    data: {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      userId: input.userId ?? null,
      oldValues: input.oldValues ?? undefined,
      newValues: input.newValues ?? undefined,
      metadata: input.metadata ?? undefined,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    },
    select: { id: true },
  });
  return row;
}
