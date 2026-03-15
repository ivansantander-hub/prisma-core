/**
 * Cliente Prisma singleton (server-only).
 * Prisma 7: adapter pg obligatorio. Inicialización perezosa para que DATABASE_URL
 * se lea en runtime (Next carga .env al arrancar; evita "Database (not available)").
 * ACID y concurrencia: una sola instancia por proceso; transacciones vía runInTransaction.
 */

import { PrismaClient } from "@/generated/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function createPrisma(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url || String(url).trim() === "") {
    throw new Error(
      "DATABASE_URL no está definida. Añádela a .env (ej: postgresql://user:pass@localhost:5432/nombre_db)"
    );
  }
  const adapter = new PrismaPg({ connectionString: url });
  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const client = createPrisma();
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = client;
  return client;
}

/** Cliente singleton; acceso perezoso para leer DATABASE_URL en el primer request. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const client = getPrisma();
    const value = (client as unknown as Record<string, unknown>)[prop as string];
    if (typeof value === "function") return (value as (...args: unknown[]) => unknown).bind(client);
    return value;
  },
});
