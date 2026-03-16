/**
 * Sync: prune + backend + registro + sidebar desde prisma-core.sync.config.json y schema.
 * 0. Prune: elimina entidades cuyo modelo ya no está en el schema (archivos, config, BD).
 * 1. Backend: genera lib/db y app/api/v1 por entidad.
 * 2. Registro: lib/entities/registry.generated.ts.
 * 3. Sidebar: Sidebar/sidebarNav.generated.ts.
 *
 * Uso: pnpm sync [entityKey] [--force]
 */
import { spawnSync } from "child_process";
import * as path from "path";

const rootDir = path.resolve(process.cwd());
const args = process.argv.slice(2).filter((a) => a !== "--force" && !a.includes(path.sep) && !a.includes("/"));
const force = process.argv.includes("--force");
const entityArg = args[0];
const cmdArgs = force ? ["--force", ...(entityArg ? [entityArg] : [])] : entityArg ? [entityArg] : [];

function run(name: string, script: string, args: string[] = []): boolean {
  console.log(`\n--- ${name} ---\n`);
  const r = spawnSync("pnpm", ["tsx", script, ...args], {
    cwd: rootDir,
    stdio: "inherit",
    shell: true,
  });
  if (r.status !== 0) {
    console.error(`\nSync falló en: ${name}`);
    return false;
  }
  return true;
}

function main(): void {
  console.log("Sync (prune → backend → registro → sidebar)");
  console.log("=============================================");

  if (
    !run("Prune", path.join(rootDir, "scripts", "generators", "prune", "generate.ts"), [])
  ) {
    process.exit(1);
  }

  if (
    !run(
      "Backend",
      path.join(rootDir, "scripts", "generators", "backend", "generate.ts"),
      cmdArgs
    )
  ) {
    process.exit(1);
  }

  if (
    !run(
      "Registro",
      path.join(rootDir, "scripts", "generators", "registry", "generate.ts"),
      []
    )
  ) {
    process.exit(1);
  }

  if (
    !run(
      "Sidebar",
      path.join(rootDir, "scripts", "generators", "sidebar", "generate.ts"),
      []
    )
  ) {
    process.exit(1);
  }

  console.log("\nSync completado.\n");
}

main();
