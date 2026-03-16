import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/client";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
import { createTask } from "@/lib/db/tasks";
import { getRequestContext } from "@/lib/api/requestContext";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(0, Number.parseInt(searchParams.get("page") ?? "0", 10));
    const pageSize = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("pageSize") ?? "25", 10))
    );
    const sortParam = searchParams.get("sort");
    const filterParam = searchParams.get("filter");
    const search = (searchParams.get("search") ?? "").trim().toLowerCase();
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    const where: Prisma.TaskWhereInput = {};

    if (search) {
      where.OR = [
        { id: { contains: search, mode: "insensitive" } },
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } }
      ];
    }
    if (filterParam) {
      try {
        const items = JSON.parse(filterParam) as Array<{ field: string; operator: string; value?: unknown }>;
        for (const item of items) {
          if (item.value == null || item.value === "") continue;
          if (typeof item.value === "object") continue;
          const v = String(item.value);
          if (item.field === "id") where.id = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "title") where.title = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "description") where.description = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
        }
      } catch {
        // ignore
      }
    }

    type OrderByItem = { id?: "asc" | "desc"; title?: "asc" | "desc"; description?: "asc" | "desc"; done?: "asc" | "desc"; createdAt?: "asc" | "desc"; updatedAt?: "asc" | "desc" };
    const orderBy: OrderByItem[] = [];
    if (sortParam) {
      try {
        const sortItems = JSON.parse(sortParam) as Array<{ field: string; sort: string }>;
        for (const { field, sort } of sortItems) {
          const dir = sort === "asc" ? "asc" : "desc";
          if (field === "id") orderBy.push({ id: dir });
          else if (field === "title") orderBy.push({ title: dir });
          else if (field === "description") orderBy.push({ description: dir });
          else if (field === "done") orderBy.push({ done: dir });
          else if (field === "createdAt") orderBy.push({ createdAt: dir });
          else if (field === "updatedAt") orderBy.push({ updatedAt: dir });
        }
      } catch {
        // ignore
      }
    }
    if (orderBy.length === 0) orderBy.push({ createdAt: "desc" } as OrderByItem);

    const [rows, rowCount] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy,
        skip: page * pageSize,
        take: pageSize,
      }),
      prisma.task.count({ where }),
    ]);

    const serialized = {
      rows: rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        done: row.done,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString()
      })),
      rowCount: Number(rowCount),
    };
    return NextResponse.json(serialized);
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
      { error: "Error al listar" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, done } = body as Record<string, unknown>;
    if (!title || typeof title !== "string" || !String(title).trim()) {
      return NextResponse.json(
        { error: "title es requerido" },
        { status: 400 }
      );
    }
    const { ip, userAgent } = getRequestContext(request);
    const row = await runInTransaction((tx) =>
      createTask(tx, { title: typeof title === "string" ? title.trim() : "", description: typeof description === "string" ? description.trim() : "", done: done === true || done === "true" }, { ip: ip ?? undefined, userAgent: userAgent ?? undefined })
    );
    return NextResponse.json(row, { status: 201 });
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Conflicto: ya existe un registro con ese valor único" },
        { status: 409 }
      );
    }
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Error al crear" },
      { status: 500 }
    );
  }
}

