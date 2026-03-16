/**
 * Servicio de usuarios (replicable).
 * Auditoría completa (oldValues/newValues), createdById/updatedById, soft delete.
 */

import type { Prisma, User } from "@/generated/client";
import type { PrismaTransaction } from "./transaction";
import { createAuditLog } from "./audit";

const SOFT_DELETE_FIELD = "deleted";

function userToJson(u: User): Record<string, unknown> {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
    createdById: u.createdById,
    updatedById: u.updatedById,
    deleted: u.deleted,
  };
}

export type CreateUserInput = {
  email: string;
  name?: string | null;
  role?: string;
};

export type UpdateUserInput = {
  email?: string;
  name?: string | null;
  role?: string;
};

export async function createUser(
  tx: PrismaTransaction,
  input: CreateUserInput,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<User> {
  const email = input.email.trim();
  const existingDeleted = await tx.user.findFirst({
    where: { email, [SOFT_DELETE_FIELD]: true },
  });

  if (existingDeleted) {
    const previous = existingDeleted;
    const user = await tx.user.update({
      where: { id: previous.id },
      data: {
        email,
        name: input.name ?? previous.name,
        role: input.role ?? previous.role,
        [SOFT_DELETE_FIELD]: false,
        updatedById: options?.auditUserId ?? null,
      },
    });
    await createAuditLog(tx, {
      action: "RESTORE",
      entityType: "User",
      entityId: user.id,
      userId: options?.auditUserId ?? null,
      oldValues: userToJson(previous) as Prisma.InputJsonValue,
      newValues: userToJson(user) as Prisma.InputJsonValue,
      metadata: { reason: "Create with same unique key (email); restored soft-deleted row" } as Prisma.InputJsonValue,
      ip: options?.ip ?? null,
      userAgent: options?.userAgent ?? null,
    });
    return user;
  }

  const user = await tx.user.create({
    data: {
      email,
      name: input.name ?? null,
      role: input.role ?? "Viewer",
      createdById: options?.auditUserId ?? null,
    },
  });
  await createAuditLog(tx, {
    action: "CREATE",
    entityType: "User",
    entityId: user.id,
    userId: options?.auditUserId ?? null,
    newValues: userToJson(user) as Prisma.InputJsonValue,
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
  const previous = await tx.user.findUnique({ where: { id } });
  if (!previous) throw new Error("User not found");
  if (input.email !== undefined) {
    const email = input.email.trim();
    const existing = await tx.user.findFirst({
      where: {
        email,
        id: { not: id },
        [SOFT_DELETE_FIELD]: false,
      },
    });
    if (existing) throw new Error("Ya existe un usuario con ese email");
  }
  const user = await tx.user.update({
    where: { id },
    data: {
      ...(input.email !== undefined && { email: input.email.trim() }),
      ...(input.name !== undefined && { name: input.name }),
      ...(input.role !== undefined && { role: input.role }),
      updatedById: options?.auditUserId ?? null,
    },
  });
  await createAuditLog(tx, {
    action: "UPDATE",
    entityType: "User",
    entityId: user.id,
    userId: options?.auditUserId ?? null,
    oldValues: userToJson(previous) as Prisma.InputJsonValue,
    newValues: userToJson(user) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return user;
}

/** Soft delete: pone deleted=true. Audit con oldValues del registro. */
export async function deleteUser(
  tx: PrismaTransaction,
  id: string,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<User> {
  const previous = await tx.user.findUnique({ where: { id } });
  if (!previous) throw new Error("User not found");
  const user = await tx.user.update({
    where: { id },
    data: { [SOFT_DELETE_FIELD]: true, updatedById: options?.auditUserId ?? null },
  });
  await createAuditLog(tx, {
    action: "SOFT_DELETE",
    entityType: "User",
    entityId: user.id,
    userId: options?.auditUserId ?? null,
    oldValues: userToJson(previous) as Prisma.InputJsonValue,
    newValues: userToJson(user) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return user;
}

/** Reactivación (soft delete revert): pone deleted=false. Audit como RESTORE. */
export async function restoreUser(
  tx: PrismaTransaction,
  id: string,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<User> {
  const previous = await tx.user.findUnique({ where: { id } });
  if (!previous) throw new Error("User not found");
  if (!previous.deleted) {
    throw new Error("User is not deleted");
  }
  const user = await tx.user.update({
    where: { id },
    data: { [SOFT_DELETE_FIELD]: false, updatedById: options?.auditUserId ?? null },
  });
  await createAuditLog(tx, {
    action: "RESTORE",
    entityType: "User",
    entityId: user.id,
    userId: options?.auditUserId ?? null,
    oldValues: userToJson(previous) as Prisma.InputJsonValue,
    newValues: userToJson(user) as Prisma.InputJsonValue,
    metadata: { reason: "Reactivar usuario" } as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return user;
}
