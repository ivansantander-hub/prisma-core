/**
 * Ejecuta una función dentro de una transacción Prisma (ACID).
 * Garantiza atomicidad: si la función lanza, se hace rollback.
 * Uso: await runInTransaction(async (tx) => { ... })
 */

import type { PrismaClient } from "@/generated/client";
import { prisma } from "./index";

export type PrismaTransaction = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export async function runInTransaction<T>(
  fn: (tx: PrismaTransaction) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => fn(tx as PrismaTransaction));
}
