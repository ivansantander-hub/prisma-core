/**
 * Generador de backend por entidad.
 * Patrón: users (ACID, runInTransaction, getRequestContext, auditoría).
 *
 * Uso: pnpm tsx scripts/generators/backend/generate.ts [entityKey] [--force]
 */
import * as fs from "fs";
import * as path from "path";

const SCALAR_TYPES = new Set(["String", "Int", "Float", "Boolean", "DateTime", "Json", "Bytes", "Decimal", "BigInt"]);
const SYSTEM_FIELDS = new Set(["id", "createdAt", "updatedAt", "createdById", "updatedById", "deleted", "deletedAt"]);

interface EntityConfig {
  model: string;
  entityKey: string;
  apiPath: string;
  title: string;
  createEnabled?: boolean;
  editEnabled?: boolean;
  deleteEnabled?: boolean;
  softDeleteField?: string;
}

interface SyncConfig {
  entities: EntityConfig[];
}

interface SchemaField {
  name: string;
  type: string;
}

function loadSyncConfig(rootDir: string): SyncConfig {
  const p = path.join(rootDir, "prisma-core.sync.config.json");
  if (!fs.existsSync(p)) throw new Error(`Config no encontrado: ${p}`);
  const raw = JSON.parse(fs.readFileSync(p, "utf-8")) as SyncConfig;
  if (!Array.isArray(raw.entities)) throw new Error("prisma-core.sync.config.json debe tener 'entities' (array)");
  return raw;
}

function parseSchemaModels(schemaPath: string): Map<string, SchemaField[]> {
  const content = fs.readFileSync(schemaPath, "utf-8");
  const result = new Map<string, SchemaField[]>();
  const modelRegex = /model\s+(\w+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = modelRegex.exec(content)) !== null) {
    const modelName = match[1];
    const start = match.index + match[0].length;
    const end = findMatchingBrace(content, start - 1);
    const block = content.slice(start, end);
    const fields: SchemaField[] = [];
    for (const line of block.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("@@")) continue;
      const fieldMatch = trimmed.match(/^(\w+)\s+(\w+)/);
      if (fieldMatch && SCALAR_TYPES.has(fieldMatch[2])) {
        fields.push({ name: fieldMatch[1], type: fieldMatch[2] });
      }
    }
    result.set(modelName, fields);
  }
  return result;
}

function findMatchingBrace(str: string, openIndex: number): number {
  let depth = 1;
  for (let i = openIndex + 1; i < str.length; i++) {
    if (str[i] === "{") depth++;
    else if (str[i] === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function modelToDelegateKey(model: string): string {
  return model.length ? model.charAt(0).toLowerCase() + model.slice(1) : model;
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function headerName(name: string): string {
  return name.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).trim();
}

function sheetKey(label: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(label) ? label : `["${label.replace(/"/g, '\\"')}"]`;
}

// --- Servicio lib/db/{entityKey}.ts ---
function buildServiceContent(entity: EntityConfig, fields: SchemaField[]): string {
  const { model, entityKey, createEnabled, editEnabled, deleteEnabled, softDeleteField } = entity;
  const delegateKey = modelToDelegateKey(model);
  const fnPrefix = delegateKey;
  const createFn = "create" + model.charAt(0).toUpperCase() + model.slice(1);
  const updateFn = "update" + model.charAt(0).toUpperCase() + model.slice(1);
  const deleteFn = "delete" + model.charAt(0).toUpperCase() + model.slice(1);

  const toJsonLines = fields
    .map((f) => (f.type === "DateTime" ? `${f.name}: t.${f.name}.toISOString()` : `${f.name}: t.${f.name}`))
    .join(",\n    ");

  const createFields = fields.filter((f) => !SYSTEM_FIELDS.has(f.name));
  const createInputLines = createFields
    .map((f) => {
      if (f.type === "String") return `  ${f.name}: string;`;
      if (f.type === "Boolean") return `  ${f.name}?: boolean;`;
      if (f.type === "Int" || f.type === "Float") return `  ${f.name}?: number;`;
      if (f.type === "DateTime") return `  ${f.name}?: string;`;
      return `  ${f.name}?: unknown;`;
    })
    .join("\n");
  const updateInputLines = createFields.map((f) => `  ${f.name}?: unknown;`).join("\n");

  const createDataLines = createFields
    .map((f) => {
      if (f.type === "String") return `${f.name}: input.${f.name}.trim(),`;
      if (f.type === "Boolean") return `${f.name}: input.${f.name} ?? false,`;
      if (f.type === "Int" || f.type === "Float") return `${f.name}: input.${f.name} ?? undefined,`;
      return `${f.name}: input.${f.name} ?? null,`;
    })
    .join("\n      ");

  const updateDataLines = createFields
    .map((f) => {
      if (f.type === "String") return `...(input.${f.name} !== undefined && typeof input.${f.name} === "string" && { ${f.name}: input.${f.name}.trim() })`;
      if (f.type === "Boolean") return `...(input.${f.name} !== undefined && (typeof input.${f.name} === "boolean" || input.${f.name} === "true" || input.${f.name} === "false") && { ${f.name}: input.${f.name} === true || input.${f.name} === "true" })`;
      if (f.type === "Int" || f.type === "Float") return `...(input.${f.name} !== undefined && typeof input.${f.name} === "number" && { ${f.name}: input.${f.name} })`;
      if (f.type === "DateTime") return `...(input.${f.name} !== undefined && typeof input.${f.name} === "string" && { ${f.name}: new Date(input.${f.name}) })`;
      return `...(input.${f.name} !== undefined && { ${f.name}: input.${f.name} })`;
    })
    .join(",\n      ");

  let deleteBlock: string;
  if (softDeleteField && deleteEnabled) {
    deleteBlock = `
  const previous = await tx.${delegateKey}.findUnique({ where: { id } });
  if (!previous) throw new Error("${model} not found");
  const row = await tx.${delegateKey}.update({
    where: { id },
    data: { ${softDeleteField}: true },
  });
  await createAuditLog(tx, {
    action: "SOFT_DELETE",
    entityType: "${model}",
    entityId: row.id,
    userId: options?.auditUserId ?? null,
    oldValues: ${fnPrefix}ToJson(previous) as Prisma.InputJsonValue,
    newValues: ${fnPrefix}ToJson(row) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return row;`;
  } else {
    deleteBlock = `
  const previous = await tx.${delegateKey}.findUnique({ where: { id } });
  if (!previous) throw new Error("${model} not found");
  const deleted = await tx.${delegateKey}.delete({ where: { id } });
  await createAuditLog(tx, {
    action: "DELETE",
    entityType: "${model}",
    entityId: id,
    userId: options?.auditUserId ?? null,
    oldValues: ${fnPrefix}ToJson(previous) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return deleted;`;
  }

  const createBlock = createEnabled
    ? `
export async function ${createFn}(
  tx: PrismaTransaction,
  input: Create${model}Input,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<${model}> {
  const row = await tx.${delegateKey}.create({
    data: {
      ${createDataLines}
    },
  });
  await createAuditLog(tx, {
    action: "CREATE",
    entityType: "${model}",
    entityId: row.id,
    userId: options?.auditUserId ?? null,
    newValues: ${fnPrefix}ToJson(row) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return row;
}
`
    : "";

  const updateBlock = editEnabled
    ? `
export async function ${updateFn}(
  tx: PrismaTransaction,
  id: string,
  input: Update${model}Input,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<${model}> {
  const previous = await tx.${delegateKey}.findUnique({ where: { id } });
  if (!previous) throw new Error("${model} not found");
  const row = await tx.${delegateKey}.update({
    where: { id },
    data: {
      ${updateDataLines}
    },
  });
  await createAuditLog(tx, {
    action: "UPDATE",
    entityType: "${model}",
    entityId: row.id,
    userId: options?.auditUserId ?? null,
    oldValues: ${fnPrefix}ToJson(previous) as Prisma.InputJsonValue,
    newValues: ${fnPrefix}ToJson(row) as Prisma.InputJsonValue,
    ip: options?.ip ?? null,
    userAgent: options?.userAgent ?? null,
  });
  return row;
}
`
    : "";

  const deleteBlockExport = deleteEnabled
    ? `
export async function ${deleteFn}(
  tx: PrismaTransaction,
  id: string,
  options?: { auditUserId?: string; ip?: string; userAgent?: string }
): Promise<${model}> {${deleteBlock}
}
`
    : "";

  return `/**
 * Servicio ${entityKey} (generado por scripts/generators/backend).
 * Patrón users: transacción + auditoría ACID.
 */

import type { Prisma } from "@/generated/client";
import type { ${model} } from "@/generated/client";
import type { PrismaTransaction } from "./transaction";
import { createAuditLog } from "./audit";

const ENTITY_TYPE = "${model}";

function ${fnPrefix}ToJson(t: ${model}): Record<string, unknown> {
  return {
    ${toJsonLines},
  };
}

export type Create${model}Input = {
${createInputLines}
};

export type Update${model}Input = {
${updateInputLines}
};
${createBlock}${updateBlock}${deleteBlockExport}
`;
}

// --- route.ts (GET list + POST) ---
function buildRouteListContent(entity: EntityConfig, fields: SchemaField[]): string {
  const { entityKey, model, title, createEnabled, softDeleteField } = entity;
  const delegateKey = modelToDelegateKey(model);
  const createFn = "create" + model.charAt(0).toUpperCase() + model.slice(1);
  const stringFields = fields.filter((f) => f.type === "String").map((f) => f.name);
  const createFields = fields.filter((f) => !SYSTEM_FIELDS.has(f.name));
  const firstRequired = createFields.find((f) => f.type === "String")?.name ?? createFields[0]?.name ?? "id";

  const whereSoftDelete =
    softDeleteField ?
      `    if (!includeDeleted) {\n      where.${softDeleteField} = false;\n    }`
    : "";

  const searchOr = stringFields.length
    ? stringFields.map((f) => `        { ${f}: { contains: search, mode: "insensitive" } }`).join(",\n        ")
    : "";

  const filterBlocks = stringFields
    .map((f) => `          if (item.field === "${f}") where.${f} = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };`)
    .join("\n");

  const orderByBlocks = fields
    .map((f, i) =>
      i === 0
        ? `          if (field === "${f.name}") orderBy.push({ ${f.name}: dir });`
        : `          else if (field === "${f.name}") orderBy.push({ ${f.name}: dir });`
    )
    .join("\n");
  const orderByType = fields.map((f) => `${f.name}?: "asc" | "desc"`).join("; ");

  const rowMap = fields
    .map((f) => (f.type === "DateTime" ? `${f.name}: row.${f.name}.toISOString()` : `${f.name}: row.${f.name}`))
    .join(",\n        ");

  const bodyDestructure = createFields.map((f) => f.name).join(", ");
  const createInputObj = createFields
    .map((f) => {
      if (f.type === "String") return `${f.name}: typeof ${f.name} === "string" ? ${f.name}.trim() : ""`;
      if (f.type === "Boolean") return `${f.name}: ${f.name} === true || ${f.name} === "true"`;
      if (f.type === "Int" || f.type === "Float") return `${f.name}: typeof ${f.name} === "number" ? ${f.name} : undefined`;
      return `${f.name}: ${f.name}`;
    })
    .join(", ");

  const postBlock = createEnabled
    ? `
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ${bodyDestructure} } = body as Record<string, unknown>;
    if (!${firstRequired} || typeof ${firstRequired} !== "string" || !String(${firstRequired}).trim()) {
      return NextResponse.json(
        { error: "${firstRequired} es requerido" },
        { status: 400 }
      );
    }
    const { ip, userAgent } = getRequestContext(request);
    const row = await runInTransaction((tx) =>
      ${createFn}(tx, { ${createInputObj} }, { ip: ip ?? undefined, userAgent: userAgent ?? undefined })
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
`
    : "";

  const listRouteCreateImport = createEnabled
    ? `import { ${createFn} } from "@/lib/db/${entityKey}";`
    : "";

  return `import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/client";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
${listRouteCreateImport ? listRouteCreateImport + "\n" : ""}import { getRequestContext } from "@/lib/api/requestContext";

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

    const where: Prisma.${model}WhereInput = {};
${whereSoftDelete}
    if (search) {
      where.OR = [
${searchOr}
      ];
    }
    if (filterParam) {
      try {
        const items = JSON.parse(filterParam) as Array<{ field: string; operator: string; value?: unknown }>;
        for (const item of items) {
          if (item.value == null || item.value === "") continue;
          if (typeof item.value === "object") continue;
          const v = String(item.value);
${filterBlocks}
        }
      } catch {
        // ignore
      }
    }

    type OrderByItem = { ${orderByType} };
    const orderBy: OrderByItem[] = [];
    if (sortParam) {
      try {
        const sortItems = JSON.parse(sortParam) as Array<{ field: string; sort: string }>;
        for (const { field, sort } of sortItems) {
          const dir = sort === "asc" ? "asc" : "desc";
${orderByBlocks}
        }
      } catch {
        // ignore
      }
    }
    if (orderBy.length === 0) orderBy.push({ createdAt: "desc" } as OrderByItem);

    const [rows, rowCount] = await Promise.all([
      prisma.${delegateKey}.findMany({
        where,
        orderBy,
        skip: page * pageSize,
        take: pageSize,
      }),
      prisma.${delegateKey}.count({ where }),
    ]);

    const serialized = {
      rows: rows.map((row) => ({
        ${rowMap}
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
${postBlock}
`;
}

// --- [id]/route.ts (GET one, PATCH, DELETE) ---
function buildRouteIdContent(entity: EntityConfig, _fields: SchemaField[]): string {
  const { entityKey, model, title, editEnabled, deleteEnabled } = entity;
  const delegateKey = modelToDelegateKey(model);
  const updateFn = "update" + model.charAt(0).toUpperCase() + model.slice(1);
  const deleteFn = "delete" + model.charAt(0).toUpperCase() + model.slice(1);
  const editFieldNames = _fields.filter((f) => !SYSTEM_FIELDS.has(f.name)).map((f) => f.name);
  const bodyDestructure = editFieldNames.length ? editFieldNames.join(", ") : "_";
  const updatePayload = editFieldNames.length ? `{ ${editFieldNames.join(", ")} }` : "{}";

  const patchBlock = editEnabled
    ? `
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { ${bodyDestructure} } = body as Record<string, unknown>;
    const { ip, userAgent } = getRequestContext(request);
    const row = await runInTransaction((tx) =>
      ${updateFn}(tx, id, ${updatePayload}, { ip: ip ?? undefined, userAgent: userAgent ?? undefined })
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
`
    : "";

  const deleteBlock = deleteEnabled
    ? `
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { ip, userAgent } = getRequestContext(request);
    const row = await runInTransaction((tx) =>
      ${deleteFn}(tx, id, { ip: ip ?? undefined, userAgent: userAgent ?? undefined })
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
`
    : "";

  const idRouteImports: string[] = [];
  if (editEnabled) idRouteImports.push(updateFn);
  if (deleteEnabled) idRouteImports.push(deleteFn);
  const idRouteImportLine =
    idRouteImports.length > 0
      ? `import { ${idRouteImports.join(", ")} } from "@/lib/db/${entityKey}";`
      : "";

  return `import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
${idRouteImportLine ? idRouteImportLine + "\n" : ""}import { getRequestContext } from "@/lib/api/requestContext";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const row = await prisma.${delegateKey}.findUnique({ where: { id } });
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
${patchBlock}${deleteBlock}
`;
}

// --- export/route.ts ---
function buildRouteExportContent(entity: EntityConfig, fields: SchemaField[]): string {
  const { entityKey, model, title, softDeleteField } = entity;
  const delegateKey = modelToDelegateKey(model);
  const stringFields = fields.filter((f) => f.type === "String").map((f) => f.name);

  const whereFirst = softDeleteField ? `    const where: Prisma.${model}WhereInput = { ${softDeleteField}: false };` : `    const where: Prisma.${model}WhereInput = {};`;
  const searchOr = stringFields.length
    ? stringFields.map((f) => `        { ${f}: { contains: search, mode: "insensitive" } }`).join(",\n        ")
    : "";
  const filterBlocks = stringFields
    .map((f) => `          if (item.field === "${f}") where.${f} = item.operator === "equals" ? v : { contains: v, mode: "insensitive" };`)
    .join("\n");
  const orderByBlocks = fields
    .map((f, i) =>
      i === 0
        ? `          if (field === "${f.name}") orderBy.push({ ${f.name}: dir });`
        : `          else if (field === "${f.name}") orderBy.push({ ${f.name}: dir });`
    )
    .join("\n");
  const orderByType = fields.map((f) => `${f.name}?: "asc" | "desc"`).join("; ");

  const sheetDataLines = fields
    .map((f) => {
      const label = headerName(f.name);
      const key = sheetKey(label);
      if (f.type === "DateTime") return `      ${key}: r.${f.name}.toISOString(),`;
      return `      ${key}: r.${f.name} ?? "",`;
    })
    .join("\n");

  return `/**
 * GET /api/v1/${entityKey}/export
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

${whereFirst}
    if (search) {
      where.OR = [
${searchOr}
      ];
    }
    if (filterParam) {
      try {
        const items = JSON.parse(filterParam) as Array<{ field: string; operator: string; value?: unknown }>;
        for (const item of items) {
          if (item.value == null || item.value === "") continue;
          if (typeof item.value === "object") continue;
          const v = String(item.value);
${filterBlocks}
        }
      } catch {
        // ignore
      }
    }

    type OrderByItem = { ${orderByType} };
    const orderBy: OrderByItem[] = [];
    if (sortParam) {
      try {
        const sortItems = JSON.parse(sortParam) as Array<{ field: string; sort: string }>;
        for (const { field, sort } of sortItems) {
          const dir = sort === "asc" ? "asc" : "desc";
${orderByBlocks}
        }
      } catch {
        // ignore
      }
    }
    if (orderBy.length === 0) orderBy.push({ createdAt: "desc" } as OrderByItem);

    const rows = await prisma.${delegateKey}.findMany({
      where,
      orderBy,
      take: MAX_EXPORT,
    });

    const sheetData = rows.map((r) => ({
${sheetDataLines}
    }));

    const ws = XLSX.utils.json_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "${title.slice(0, 31)}");

    const buffer = XLSX.write(wb, {
      type: "buffer",
      bookType: "xlsx",
      bookSST: false,
    }) as Buffer;

    const filename = \`${entityKey.replace(/\//g, "-")}-\${new Date().toISOString().slice(0, 10)}.xlsx\`;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": \`attachment; filename="\${filename}"\`,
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
`;
}

// --- main ---
function main() {
  const rootDir = path.resolve(process.cwd());
  const schemaPath = path.join(rootDir, "prisma", "schema.prisma");
  const force = process.argv.includes("--force");
  const filterKey = process.argv.find(
    (a) => a !== "--force" && !a.endsWith("generate.ts") && !a.includes(path.sep) && !a.includes("/")
  );

  if (!fs.existsSync(schemaPath)) {
    console.error("Schema no encontrado:", schemaPath);
    process.exit(1);
  }

  const config = loadSyncConfig(rootDir);
  const models = parseSchemaModels(schemaPath);

  const entities = filterKey
    ? config.entities.filter((e) => e.entityKey === filterKey)
    : config.entities;

  if (entities.length === 0) {
    console.log(filterKey ? `Entidad "${filterKey}" no está en prisma-core.sync.config.json.` : "No hay entidades en config.");
    process.exit(0);
  }

  console.log("Generador backend (patrón users, ACID, auditoría)");
  console.log("----------------------------------------");

  for (const entity of entities) {
    const fields = models.get(entity.model);
    if (!fields?.length) {
      console.warn(`  Omitido ${entity.entityKey}: modelo "${entity.model}" no encontrado en schema.`);
      continue;
    }

    const servicePath = path.join(rootDir, "lib", "db", `${entity.entityKey}.ts`);
    const apiBase = path.join(rootDir, "app", "api", "v1", entity.apiPath.replace(/^\/api\/v1\//, ""));
    const routePath = path.join(apiBase, "route.ts");

    if (!force && fs.existsSync(servicePath)) {
      console.log(`  ${entity.entityKey}: ya existe (usa --force para regenerar).`);
      continue;
    }

    console.log(`  Generando backend: ${entity.entityKey} (${entity.model})`);

    fs.writeFileSync(servicePath, buildServiceContent(entity, fields), "utf-8");
    ensureDir(apiBase);
    fs.writeFileSync(routePath, buildRouteListContent(entity, fields), "utf-8");

    const idDir = path.join(apiBase, "[id]");
    ensureDir(idDir);
    fs.writeFileSync(path.join(idDir, "route.ts"), buildRouteIdContent(entity, fields), "utf-8");

    const exportDir = path.join(apiBase, "export");
    ensureDir(exportDir);
    fs.writeFileSync(path.join(exportDir, "route.ts"), buildRouteExportContent(entity, fields), "utf-8");
  }

  console.log("----------------------------------------");
  console.log("Listo.");
}

main();
