/**
 * Servicio audit-logs (generado por scripts/generators/backend).
 * Patrón users: transacción + auditoría ACID.
 */

import type { Prisma } from "@/generated/client";
import type { PrismaCoreAuditLog } from "@/generated/client";
import type { PrismaTransaction } from "./transaction";
import { createAuditLog } from "./audit";

const ENTITY_TYPE = "PrismaCoreAuditLog";

function prismaCoreAuditLogToJson(t: PrismaCoreAuditLog): Record<string, unknown> {
  return {
    id: t.id,
    action: t.action,
    entityType: t.entityType,
    entityId: t.entityId,
    userId: t.userId,
    oldValues: t.oldValues,
    newValues: t.newValues,
    metadata: t.metadata,
    ip: t.ip,
    userAgent: t.userAgent,
    createdAt: t.createdAt.toISOString(),
  };
}

export type CreatePrismaCoreAuditLogInput = {
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  oldValues?: unknown;
  newValues?: unknown;
  metadata?: unknown;
  ip: string;
  userAgent: string;
};

export type UpdatePrismaCoreAuditLogInput = {
  action?: unknown;
  entityType?: unknown;
  entityId?: unknown;
  userId?: unknown;
  oldValues?: unknown;
  newValues?: unknown;
  metadata?: unknown;
  ip?: unknown;
  userAgent?: unknown;
};

