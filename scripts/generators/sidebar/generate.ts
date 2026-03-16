/**
 * Genera sidebarNav.generated.ts desde prisma-core.sync.config.json.
 * Orden según config; Sidebar importa este archivo para los ítems de entidades.
 */
import * as fs from "fs";
import * as path from "path";

interface EntityConfigSync {
  entityKey: string;
  title: string;
}

interface SyncConfig {
  entities: EntityConfigSync[];
}

function loadSyncConfig(rootDir: string): SyncConfig {
  const p = path.join(rootDir, "prisma-core.sync.config.json");
  if (!fs.existsSync(p)) throw new Error(`Config no encontrado: ${p}`);
  const raw = JSON.parse(fs.readFileSync(p, "utf-8")) as SyncConfig;
  if (!Array.isArray(raw.entities)) throw new Error("prisma-core.sync.config.json debe tener 'entities' (array)");
  return raw;
}

function main(): void {
  const rootDir = path.resolve(process.cwd());
  const config = loadSyncConfig(rootDir);

  const lines = config.entities.map(
    (e) => `  { label: "${e.title.replace(/"/g, '\\"')}", href: "/${e.entityKey}" }`
  );

  const outPath = path.join(rootDir, "components", "organisms", "Sidebar", "sidebarNav.generated.ts");
  const content = `/**
 * Nav de entidades generado por scripts/generators/sidebar/generate.ts.
 * No editar a mano; se sobrescribe con pnpm sync.
 */

export const entityNavItems = [\n${lines.join(",\n")}\n];
`;

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content, "utf-8");
  console.log("  Sidebar nav generado:", outPath);
}

main();
