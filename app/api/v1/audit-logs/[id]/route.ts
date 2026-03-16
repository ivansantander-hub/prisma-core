import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
import { getRequestContext } from "@/lib/api/requestContext";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const row = await prisma.prismaCoreAuditLog.findUnique({ where: { id } });
    if (!row) {
      return NextResponse.json({ error: "No encontrado" }, { status: 404 });
    }
    return NextResponse.json(row);
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Error al obtener" },
      { status: 500 }
    );
  }
}

