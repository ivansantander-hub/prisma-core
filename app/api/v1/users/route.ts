import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/client";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
import { createUser } from "@/lib/db/users";
import { getRequestContext } from "@/lib/api/requestContext";
import { getSessionUserId } from "@/lib/auth";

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

    const where: Prisma.UserWhereInput = {};
    if (!includeDeleted) {
      where.deleted = false;
    }
    if (search) {
      where.OR = [
        { email: { contains: search, mode: "insensitive" } },
        { name: { contains: search, mode: "insensitive" } },
        { role: { contains: search, mode: "insensitive" } },
      ];
    }
    if (filterParam) {
      try {
        const items = JSON.parse(filterParam) as Array<{ field: string; operator: string; value?: unknown }>;
        for (const item of items) {
          if (item.value == null || item.value === "") continue;
          if (typeof item.value === "object") continue; // evita "[object Object]" en filtros MUI
          const v = String(item.value);
          if (item.field === "email") where.email = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
          if (item.field === "role") where.role = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };
        }
      } catch {
        // ignore
      }
    }

    type OrderByItem = { email?: "asc" | "desc"; name?: "asc" | "desc"; role?: "asc" | "desc"; createdAt?: "asc" | "desc" };
    const orderBy: OrderByItem[] = [];
    if (sortParam) {
      try {
        const sortItems = JSON.parse(sortParam) as Array<{ field: string; sort: string }>;
        for (const { field, sort } of sortItems) {
          const dir = sort === "asc" ? "asc" : "desc";
          if (field === "email") orderBy.push({ email: dir });
          else if (field === "name") orderBy.push({ name: dir });
          else if (field === "role") orderBy.push({ role: dir });
          else if (field === "createdAt") orderBy.push({ createdAt: dir });
        }
      } catch {
        // ignore
      }
    }
    if (orderBy.length === 0) orderBy.push({ createdAt: "desc" });

    const [rows, rowCount] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy,
        skip: page * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);

    const serialized = {
      rows: rows.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        auth0Id: u.auth0Id,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
        createdById: u.createdById,
        updatedById: u.updatedById,
        deleted: u.deleted,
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
    if (code === "P2022") {
      return NextResponse.json(
        { error: "El esquema de la base de datos no coincide con el modelo User. Ejecuta: pnpm prisma migrate deploy" },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Error al listar usuarios" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, role } = body as { email?: string; name?: string; role?: string };
    if (!email || typeof email !== "string" || !email.trim()) {
      return NextResponse.json(
        { error: "email es requerido" },
        { status: 400 }
      );
    }
    const { ip, userAgent } = getRequestContext(request);
    const auditUserId = await getSessionUserId(request);
    const user = await runInTransaction((tx) =>
      createUser(tx, { email: email.trim(), name: name ?? null, role }, { auditUserId: auditUserId ?? undefined, ip: ip ?? undefined, userAgent: userAgent ?? undefined })
    );
    return NextResponse.json(user, { status: 201 });
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "El email ya está registrado" },
        { status: 409 }
      );
    }
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    if (code === "P2022") {
      return NextResponse.json(
        { error: "El esquema de la base de datos no coincide con el modelo User. Ejecuta: pnpm prisma migrate deploy" },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Error al crear usuario" },
      { status: 500 }
    );
  }
}
