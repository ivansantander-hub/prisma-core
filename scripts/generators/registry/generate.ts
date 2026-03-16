/**
 * Genera lib/entities/registry.generated.ts desde prisma-core.sync.config.json y schema.
 * Solo entidades con modelo en schema; el registro manual (users, audit-logs) puede sobreescribir en registry.tsx.
 */
import * as fs from "fs";
import * as path from "path";

const SCALAR_TYPES = new Set(["String", "Int", "Float", "Boolean", "DateTime", "Json", "Bytes", "Decimal", "BigInt"]);
const SYSTEM_FIELDS = new Set(["id", "createdAt", "updatedAt", "createdById", "updatedById", "deleted", "deletedAt"]);

interface EntityConfigSync {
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
  entities: EntityConfigSync[];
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

function headerLabel(name: string): string {
  return name.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).trim();
}

function formFieldType(schemaType: string, name: string): "text" | "email" | "number" | "select" {
  if (schemaType === "String") return name === "email" ? "email" : "text";
  if (schemaType === "Int" || schemaType === "Float") return "number";
  if (schemaType === "Boolean") return "select";
  return "text";
}

function formFieldOptions(schemaType: string): Record<string, string> | undefined {
  if (schemaType === "Boolean") return { true: "Sí", false: "No" };
  return undefined;
}

function main(): void {
  const rootDir = path.resolve(process.cwd());
  const schemaPath = path.join(rootDir, "prisma", "schema.prisma");
  if (!fs.existsSync(schemaPath)) {
    console.error("Schema no encontrado:", schemaPath);
    process.exit(1);
  }

  const config = loadSyncConfig(rootDir);
  const models = parseSchemaModels(schemaPath);

  const entries: string[] = [];
  for (const entity of config.entities) {
    const fields = models.get(entity.model);
    if (!fields?.length) {
      console.warn(`  Omitido ${entity.entityKey}: modelo "${entity.model}" no encontrado en schema.`);
      continue;
    }

    const createFields = fields.filter((f) => !SYSTEM_FIELDS.has(f.name));
    const columnLinesFixed = fields.map((f) => {
      if (f.type === "DateTime") {
        return `      { field: "${f.name}", headerName: "${headerLabel(f.name)}", width: 180, type: "dateTime", valueFormatter: dateTimeFormatter }`;
      }
      const w = f.name === "id" ? 120 : 150;
      return `      { field: "${f.name}", headerName: "${headerLabel(f.name)}", width: ${w} }`;
    });

    const createFieldsLines = createFields.map((f, i) => {
      const type = formFieldType(f.type, f.name);
      const opts = formFieldOptions(f.type);
      const required = i === 0 && (type === "text" || type === "email");
      if (opts) return `      { name: "${f.name}", label: "${headerLabel(f.name)}", type: "${type}", options: { true: "Sí", false: "No" } }`;
      return `      { name: "${f.name}", label: "${headerLabel(f.name)}", type: "${type}"${required ? ", required: true" : ""} }`;
    });
    const editFieldsLines = createFields
      .filter((f) => f.name !== "id")
      .map((f) => {
        const type = formFieldType(f.type, f.name);
        if (f.type === "Boolean") return `      { name: "${f.name}", label: "${headerLabel(f.name)}", type: "select", options: { true: "Sí", false: "No" } }`;
        return `      { name: "${f.name}", label: "${headerLabel(f.name)}", type: "${type}" }`;
      });

    const apiPath = entity.apiPath.replace(/^\/api\/v1\//, "").replace(/\/$/, "");
    const searchPlaceholder = `Buscar ${entity.title.toLowerCase()}…`;

    const softDeleteLine = entity.softDeleteField ? `\n    softDeleteField: "${entity.softDeleteField}",` : "";
    const entityTypeForAudit = `\n    entityTypeForAudit: "${entity.model}",`;

    entries.push(`  "${entity.entityKey}": {
    key: "${entity.entityKey}",
    title: "${entity.title}",
    apiUrl: "${entity.apiPath}",
    exportUrl: "${entity.apiPath}/export",
    searchPlaceholder: "${searchPlaceholder}",
    createEnabled: ${entity.createEnabled ?? false},
    editEnabled: ${entity.editEnabled ?? false},
    deleteEnabled: ${entity.deleteEnabled ?? false},
    createFields: [${createFieldsLines.join(",\n")}],
    editFields: [${editFieldsLines.join(",\n")}],
    createSchema: emptySchema,
    updateSchema: emptySchema,
    getDeleteLabel: (row) => String(row?.id ?? row?.title ?? ""),
    columns: [${columnLinesFixed.join(",\n")}],${softDeleteLine}${entityTypeForAudit}
  }`);
  }

  const outPath = path.join(rootDir, "lib", "entities", "registry.generated.ts");
  const content = `/**
 * Registro de entidades generado por scripts/generators/registry/generate.ts.
 * No editar a mano; se sobrescribe con pnpm sync.
 */

import { z } from "zod";
import type { EntityConfig } from "./types";

const emptySchema = z.object({});
const dateTimeFormatter = (value: unknown) =>
  value ? new Date(value as string).toLocaleString() : "";

export const entityRegistryGenerated: Record<string, EntityConfig> = {
${entries.join(",\n")}
};
`;

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content, "utf-8");
  console.log("  Registro generado:", outPath);
}

main();
