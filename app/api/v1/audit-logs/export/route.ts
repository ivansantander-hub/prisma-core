/**
 * GET /api/v1/audit-logs/export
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

    const where: Prisma.PrismaCoreAuditLogWhereInput = {};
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

    const rows = await prisma.prismaCoreAuditLog.findMany({
      where,
      orderBy,
      take: MAX_EXPORT,
    });

    const sheetData = rows.map((r) => ({
      Id: r.id ?? "",
      Action: r.action ?? "",
      ["Entity Type"]: r.entityType ?? "",
      ["Entity Id"]: r.entityId ?? "",
      ["User Id"]: r.userId ?? "",
      ["Old Values"]: r.oldValues ?? "",
      ["New Values"]: r.newValues ?? "",
      Metadata: r.metadata ?? "",
      Ip: r.ip ?? "",
      ["User Agent"]: r.userAgent ?? "",
      ["Created At"]: r.createdAt.toISOString(),
    }));

    const ws = XLSX.utils.json_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Audit logs");

    const buffer = XLSX.write(wb, {
      type: "buffer",
      bookType: "xlsx",
      bookSST: false,
    }) as Buffer;

    const filename = `audit-logs-${new Date().toISOString().slice(0, 10)}.xlsx`;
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
