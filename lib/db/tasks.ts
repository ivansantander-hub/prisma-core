/**
 * Servicio tasks (generado por scripts/generators/backend).
 * Patrón users: transacción + auditoría ACID.
 */

import type { Prisma } from "@/generated/client";
import type { Task } from "@/generated/client";
import type { PrismaTransaction } from "./transaction";
import { createAuditLog } from "./audit";

const ENTITY_TYPE = "Task";

function taskToJson(t: Task): Record<string, unknown> {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    done: t.done,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

export type CreateTaskInput = {
  title: string;
  description: string;
  done?: boolean;
};

export type UpdateTaskInput = {
  title?: unknown;
  description?: unknown;
  done?: unknown;
};

export async function createTask(
  tx: PrismaTransaction,
  input: CreateTaskInput,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<Task> {
  const row = await tx.task.create({
    data: {
      title: input.title.trim(),
      description: input.description.trim(),
      done: input.done ?? false,
    },
  });
  await createAuditLog(tx, {
    action: "CREATE",
    entityType: "Task",
    entityId: row.id,
    userId: options?.auditUserId ?? null,
    newValues: taskToJson(row) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return row;
}

export async function updateTask(
  tx: PrismaTransaction,
  id: string,
  input: UpdateTaskInput,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<Task> {
  const previous = await tx.task.findUnique({ where: { id } });
  if (!previous) throw new Error("Task not found");
  const row = await tx.task.update({
    where: { id },
    data: {
      ...(input.title !== undefined && typeof input.title === "string" && { title: input.title.trim() }),
      ...(input.description !== undefined && typeof input.description === "string" && { description: input.description.trim() }),
      ...(input.done !== undefined && (typeof input.done === "boolean" || input.done === "true" || input.done === "false") && { done: input.done === true || input.done === "true" })
    },
  });
  await createAuditLog(tx, {
    action: "UPDATE",
    entityType: "Task",
    entityId: row.id,
    userId: options?.auditUserId ?? null,
    oldValues: taskToJson(previous) as Prisma.InputJsonValue,
    newValues: taskToJson(row) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return row;
}

export async function deleteTask(
  tx: PrismaTransaction,
  id: string,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<Task> {
  const previous = await tx.task.findUnique({ where: { id } });
  if (!previous) throw new Error("Task not found");
  const deleted = await tx.task.delete({ where: { id } });
  await createAuditLog(tx, {
    action: "DELETE",
    entityType: "Task",
    entityId: id,
    userId: options?.auditUserId ?? null,
    oldValues: taskToJson(previous) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return deleted;
}

