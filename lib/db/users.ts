/**
 * Servicio de usuarios (replicable).
 * Operaciones con transacción para consistencia y opcional audit.
 */

import type { User } from "@/generated/client";
import type { PrismaTransaction } from "./transaction";
import { createAuditLog } from "./audit";

export type CreateUserInput = {
  email: string;
  name?: string | null;
  role?: string;
};

export type UpdateUserInput = {
  name?: string | null;
  role?: string;
};

export async function createUser(
  tx: PrismaTransaction,
  input: CreateUserInput,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<User> {
  const user = await tx.user.create({
    data: {
      email: input.email,
      name: input.name ?? null,
      role: input.role ?? "Viewer",
    },
  });
  await createAuditLog(tx, {
    action: "CREATE",
    entityType: "User",
    entityId: user.id,
    userId: options?.auditUserId ?? null,
    metadata: { email: input.email },
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return user;
}

export async function updateUser(
  tx: PrismaTransaction,
  id: string,
  input: UpdateUserInput,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<User> {
  const user = await tx.user.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.role !== undefined && { role: input.role }),
    },
  });
  await createAuditLog(tx, {
    action: "UPDATE",
    entityType: "User",
    entityId: user.id,
    userId: options?.auditUserId ?? null,
    metadata: input,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return user;
}

export async function deleteUser(
  tx: PrismaTransaction,
  id: string,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<User> {
  const user = await tx.user.delete({ where: { id } });
  await createAuditLog(tx, {
    action: "DELETE",
    entityType: "User",
    entityId: user.id,
    userId: options?.auditUserId ?? null,
    metadata: { email: user.email },
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return user;
}
