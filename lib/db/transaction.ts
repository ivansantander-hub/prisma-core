/**
 * Ejecuta una función dentro de una transacción Prisma (ACID).
 *
 * ACID:
 * - Atomicidad: si la función lanza, se hace rollback de toda la tx (p. ej. create + audit log).
 * - Consistencia: constraints del schema (unique, FK) se respetan; P2002/P2025 se devuelven como 409/404.
 * - Aislamiento: nivel por defecto del motor (PostgreSQL Read Committed); escrituras concurrentes = último gana.
 * - Durabilidad: garantizada por PostgreSQL al hacer commit.
 *
 * Concurrencia: las mutaciones (create/update/delete) usan esta tx; no hay bloqueo optimista (version).
 * Para conflictos de actualización simultánea se puede añadir un campo `version` y WHERE version = X en updates.
 *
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
