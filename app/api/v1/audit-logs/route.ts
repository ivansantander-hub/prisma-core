/**
 * API server-side para DataGrid de audit logs.
 * Query params: page, pageSize, sort (JSON), filter (JSON), search.
 * Respuesta: { rows, rowCount }
 */

import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/client";
import { prisma } from "@/lib/db";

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

    const where: Prisma.PrismaCoreAuditLogWhereInput = {};
    const entityType = searchParams.get("entityType")?.trim();
    const entityId = searchParams.get("entityId")?.trim();
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;

    if (search) {
      where.OR = [
        { action: { contains: search, mode: "insensitive" } },
        { entityType: { contains: search, mode: "insensitive" } },
        { entityId: { contains: search, mode: "insensitive" } },
      ];
    }

    if (filterParam) {
      try {
        const items = JSON.parse(filterParam) as Array<{
          field: string;
          operator: string;
          value?: unknown;
        }>;
        for (const item of items) {
          if (item.value == null || item.value === "") continue;
          if (typeof item.value === "object") continue;
          const v = String(item.value);
          if (item.field === "action")
            where.action = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "entityType")
            where.entityType = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
        }
      } catch {
        // ignore invalid filter
      }
    }

    type OrderByItem = { action?: "asc" | "desc"; entityType?: "asc" | "desc"; entityId?: "asc" | "desc"; userId?: "asc" | "desc"; createdAt?: "asc" | "desc" };
    const orderBy: OrderByItem[] = [];
    if (sortParam) {
      try {
        const sortItems = JSON.parse(sortParam) as Array<{ field: string; sort: string }>;
        for (const { field, sort } of sortItems) {
          const dir = sort === "asc" ? "asc" : "desc";
          if (field === "action") orderBy.push({ action: dir });
          else if (field === "entityType") orderBy.push({ entityType: dir });
          else if (field === "entityId") orderBy.push({ entityId: dir });
          else if (field === "userId") orderBy.push({ userId: dir });
          else if (field === "createdAt") orderBy.push({ createdAt: dir });
        }
      } catch {
        // ignore
      }
    }
    if (orderBy.length === 0) orderBy.push({ createdAt: "desc" });

    const [rows, rowCount] = await Promise.all([
      prisma.prismaCoreAuditLog.findMany({
        where,
        orderBy,
        skip: page * pageSize,
        take: pageSize,
      }),
      prisma.prismaCoreAuditLog.count({ where }),
    ]);

    const serialized = {
      rows: rows.map((r) => ({
        id: r.id,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        userId: r.userId,
        oldValues: r.oldValues,
        newValues: r.newValues,
        metadata: r.metadata,
        ip: r.ip,
        userAgent: r.userAgent,
        createdAt: r.createdAt.toISOString(),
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
      { error: "Error al listar audit logs" },
      { status: 500 }
    );
  }
}
