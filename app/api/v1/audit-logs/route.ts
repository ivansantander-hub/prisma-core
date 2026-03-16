import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/client";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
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
    const entityTypeParam = searchParams.get("entityType")?.trim();
    const entityIdParam = searchParams.get("entityId")?.trim();

    const where: Prisma.PrismaCoreAuditLogWhereInput = {};

    if (entityTypeParam) where.entityType = entityTypeParam;
    if (entityIdParam) where.entityId = entityIdParam;

    if (search) {
      where.OR = [
        { id: { contains: search, mode: "insensitive" } },
                { action: { contains: search, mode: "insensitive" } },
                { entityType: { contains: search, mode: "insensitive" } },
                { entityId: { contains: search, mode: "insensitive" } },
                { userId: { contains: search, mode: "insensitive" } },
                { ip: { contains: search, mode: "insensitive" } },
                { userAgent: { contains: search, mode: "insensitive" } }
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
          if (item.field === "action") where.action = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "entityType") where.entityType = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "entityId") where.entityId = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "userId") where.userId = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "ip") where.ip = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "userAgent") where.userAgent = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
        }
      } catch {
        // ignore
      }
    }

    type OrderByItem = { id?: "asc" | "desc"; action?: "asc" | "desc"; entityType?: "asc" | "desc"; entityId?: "asc" | "desc"; userId?: "asc" | "desc"; oldValues?: "asc" | "desc"; newValues?: "asc" | "desc"; metadata?: "asc" | "desc"; ip?: "asc" | "desc"; userAgent?: "asc" | "desc"; createdAt?: "asc" | "desc" };
    const orderBy: OrderByItem[] = [];
    if (sortParam) {
      try {
        const sortItems = JSON.parse(sortParam) as Array<{ field: string; sort: string }>;
        for (const { field, sort } of sortItems) {
          const dir = sort === "asc" ? "asc" : "desc";
          if (field === "id") orderBy.push({ id: dir });
          else if (field === "action") orderBy.push({ action: dir });
          else if (field === "entityType") orderBy.push({ entityType: dir });
          else if (field === "entityId") orderBy.push({ entityId: dir });
          else if (field === "userId") orderBy.push({ userId: dir });
          else if (field === "oldValues") orderBy.push({ oldValues: dir });
          else if (field === "newValues") orderBy.push({ newValues: dir });
          else if (field === "metadata") orderBy.push({ metadata: dir });
          else if (field === "ip") orderBy.push({ ip: dir });
          else if (field === "userAgent") orderBy.push({ userAgent: dir });
          else if (field === "createdAt") orderBy.push({ createdAt: dir });
        }
      } catch {
        // ignore
      }
    }
    if (orderBy.length === 0) orderBy.push({ createdAt: "desc" } as OrderByItem);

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
      rows: rows.map((row) => ({
        id: row.id,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        userId: row.userId,
        oldValues: row.oldValues,
        newValues: row.newValues,
        metadata: row.metadata,
        ip: row.ip,
        userAgent: row.userAgent,
        createdAt: row.createdAt.toISOString()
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

