import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
import { updateTask, deleteTask } from "@/lib/db/tasks";
import { getRequestContext } from "@/lib/api/requestContext";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const row = await prisma.task.findUnique({ where: { id } });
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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, description, done } = body as Record<string, unknown>;
    const { ip, userAgent } = getRequestContext(request);
    const row = await runInTransaction((tx) =>
      updateTask(tx, id, { title, description, done }, { ip: ip ?? undefined, userAgent: userAgent ?? undefined })
    );
    return NextResponse.json(row);
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P2025") {
      return NextResponse.json(
        { error: "No encontrado" },
        { status: 404 }
      );
    }
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Error al actualizar" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { ip, userAgent } = getRequestContext(request);
    const row = await runInTransaction((tx) =>
      deleteTask(tx, id, { ip: ip ?? undefined, userAgent: userAgent ?? undefined })
    );
    return NextResponse.json(row);
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P2025") {
      return NextResponse.json(
        { error: "No encontrado" },
        { status: 404 }
      );
    }
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Error al eliminar" },
      { status: 500 }
    );
  }
}

