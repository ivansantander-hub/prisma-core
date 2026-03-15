/**
 * GET /api/health
 * Readiness: comprueba que DATABASE_URL esté definida y que la DB responda.
 * Útil para despliegue y diagnóstico (P1003 = DB no existe o URL incorrecta).
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const url = process.env.DATABASE_URL;
  if (!url || String(url).trim() === "") {
    return NextResponse.json(
      {
        ok: false,
        error: "DATABASE_URL no definida. Añade en .env: postgresql://USER:PASSWORD@HOST:PORT/NOMBRE_DB",
      },
      { status: 503 }
    );
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    return NextResponse.json(
      {
        ok: false,
        error: "Base de datos no alcanzable",
        detail: code === "P1003" ? "La base de datos no existe. Créala y ejecuta: pnpm db:migrate" : message,
      },
      { status: 503 }
    );
  }
}
