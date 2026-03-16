/**
 * GET /api/v1/tasks/export
 * Exporta a Excel (mismos params: search, sort, filter).
 */

import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/client";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";

const MAX_EXPORT = 10_000;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sortParam = searchParams.get("sort");
    const filterParam = searchParams.get("filter");
    const search = (searchParams.get("search") ?? "").trim().toLowerCase();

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

    const rows = await prisma.task.findMany({
      where,
      orderBy,
      take: MAX_EXPORT,
    });

    const sheetData = rows.map((r) => ({
      Id: r.id ?? "",
      Title: r.title ?? "",
      Description: r.description ?? "",
      Done: r.done ?? "",
      ["Created At"]: r.createdAt.toISOString(),
      ["Updated At"]: r.updatedAt.toISOString(),
    }));

    const ws = XLSX.utils.json_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tareas");

    const buffer = XLSX.write(wb, {
      type: "buffer",
      bookType: "xlsx",
      bookSST: false,
    }) as Buffer;

    const filename = `tasks-${new Date().toISOString().slice(0, 10)}.xlsx`;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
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
      { error: "Error al exportar" },
      { status: 500 }
    );
  }
}
