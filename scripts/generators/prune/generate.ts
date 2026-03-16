/**
 * Prune: elimina entidades cuyo modelo ya no existe en el schema.
 * - Quita la entidad de prisma-core.sync.config.json
 * - Borra lib/db/{entityKey}.ts
 * - Borra app/api/v1/{entityKey}/ (rutas generadas)
 * - Borra registros en prisma_core.entity_config (y column_config por CASCADE)
 *
 * No modifica backend, registry ni sidebar; solo limpia lo que ya no aplica.
 * Se ejecuta al inicio del sync para que los demás generadores no vean entidades obsoletas.
 *
 * Uso: pnpm tsx scripts/generators/prune/generate.ts
 */
import * as fs from "node:fs";
import * as path from "node:path";

interface EntityEntry {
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
  entities: EntityEntry[];
}

function getSchemaModelNames(schemaPath: string): Set<string> {
  const content = fs.readFileSync(schemaPath, "utf-8");
  const names = new Set<string>();
  const modelRegex = /model\s+(\w+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = modelRegex.exec(content)) !== null) {
    names.add(match[1]);
  }
  return names;
}

function loadSyncConfig(configPath: string): SyncConfig {
  const raw = JSON.parse(fs.readFileSync(configPath, "utf-8")) as SyncConfig;
  if (!Array.isArray(raw.entities)) throw new Error("prisma-core.sync.config.json debe tener 'entities' (array)");
  return raw;
}

function rmFile(filePath: string): void {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    console.log("    Eliminado archivo:", filePath);
  }
}

function rmDirRecursive(dirPath: string): void {
  if (!fs.existsSync(dirPath)) return;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dirPath, e.name);
    if (e.isDirectory()) rmDirRecursive(full);
    else fs.unlinkSync(full);
  }
  fs.rmdirSync(dirPath);
  console.log("    Eliminada carpeta:", dirPath);
}

async function deleteEntityConfigFromDb(entityKeys: string[], rootDir: string): Promise<void> {
  if (entityKeys.length === 0) return;
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) {
    console.warn("    .env no encontrado; se omite limpieza de entity_config en la BD.");
    return;
  }
  require("dotenv/config");
  if (!process.env.DATABASE_URL?.trim()) {
    console.warn("    DATABASE_URL no definida; se omite limpieza de entity_config en la BD.");
    return;
  }
  try {
    const clientPath = path.join(rootDir, "generated", "client");
    if (!fs.existsSync(clientPath + ".ts") && !fs.existsSync(clientPath + ".js")) {
      console.warn("    generated/client no encontrado; se omite limpieza de entity_config en la BD.");
      return;
    }
    const { createRequire } = await import("node:module");
    const require = createRequire(path.join(rootDir, "package.json"));
    const { PrismaClient } = require(path.join(rootDir, "generated", "client"));
    const { PrismaPg } = await import("@prisma/adapter-pg");
    const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
    const prisma = new PrismaClient({ adapter });
    const result = await prisma.prismaCoreEntityConfig.deleteMany({
      where: { entityKey: { in: entityKeys } },
    });
    await prisma.$disconnect();
    if (result.count > 0) console.log("    Eliminados", result.count, "registro(s) en entity_config (BD).");
  } catch (e) {
    console.warn("    No se pudo limpiar entity_config en la BD:", e instanceof Error ? e.message : e);
  }
}

async function main(): Promise<void> {
  const rootDir = path.resolve(process.cwd());
  const schemaPath = path.join(rootDir, "prisma", "schema.prisma");
  const configPath = path.join(rootDir, "prisma-core.sync.config.json");

  if (!fs.existsSync(schemaPath)) {
    console.error("Schema no encontrado:", schemaPath);
    process.exit(1);
  }
  if (!fs.existsSync(configPath)) {
    console.error("Config no encontrado:", configPath);
    process.exit(1);
  }

  const modelNames = getSchemaModelNames(schemaPath);
  const config = loadSyncConfig(configPath);
  const toRemove = config.entities.filter((e) => !modelNames.has(e.model));
  if (toRemove.length === 0) {
    console.log("Prune: ningún modelo eliminado del schema; no hay nada que limpiar.");
    return;
  }

  console.log("Prune: entidades a eliminar (modelo ya no está en schema):");
  for (const e of toRemove) {
    console.log("  -", e.entityKey, "(" + e.model + ")");
  }

  const removedKeys: string[] = [];
  for (const e of toRemove) {
    const servicePath = path.join(rootDir, "lib", "db", `${e.entityKey}.ts`);
    const apiDir = path.join(rootDir, "app", "api", "v1", e.apiPath.replace(/^\/api\/v1\//, "").replace(/\/$/, ""));

    rmFile(servicePath);
    rmDirRecursive(apiDir);
    removedKeys.push(e.entityKey);
  }

  const kept = config.entities.filter((e) => modelNames.has(e.model));
  fs.writeFileSync(configPath, JSON.stringify({ entities: kept }, null, 2), "utf-8");
  console.log("  Config actualizado: eliminadas", toRemove.length, "entidad(es) de prisma-core.sync.config.json.");

  await deleteEntityConfigFromDb(removedKeys, rootDir);
  console.log("Prune completado.");
}

main();
