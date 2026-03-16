# Comando sync

El comando **sync** es el punto de entrada para **prune** (limpiar entidades eliminadas del schema) y para generar backend, registro de entidades y navegación del sidebar a partir del schema de Prisma y de `prisma-core.sync.config.json`.

## Uso

Desde la raíz del proyecto:

```bash
pnpm sync
```

- **Sin argumentos:** procesa todas las entidades definidas en el config.
- **Una entidad:** `pnpm sync tasks` — solo genera backend (y luego registro y sidebar para todas; los generadores de registro y sidebar no filtran por entidad).
- **Regenerar existentes:** `pnpm sync --force` — el generador de backend sobrescribe archivos que ya existan (p. ej. `lib/db/tasks.ts`).

Ejemplos:

```bash
pnpm sync
pnpm sync tasks
pnpm sync --force
pnpm sync tasks --force
```

## Orden de ejecución

Sync ejecuta cuatro pasos en este orden:

1. **Prune** — `scripts/generators/prune/generate.ts`
   - Compara el schema con el config y elimina del proyecto todo lo que corresponda a modelos que ya no existen en el schema: borra `lib/db/{entityKey}.ts`, la carpeta `app/api/v1/{entityKey}/`, la entrada en el config y los registros en `prisma_core.entity_config` (y column_config por CASCADE). Si no hay BD o cliente Prisma, solo limpia archivos y config.
   - Si no hay entidades que eliminar, no hace cambios y continúa.

2. **Backend** — `scripts/generators/backend/generate.ts`
   - Para cada entidad del config cuyo modelo exista en el schema: escribe `lib/db/{entityKey}.ts` y las rutas en `app/api/v1/{entityKey}/` (list, [id], export).
   - Si se pasa `entityKey` (p. ej. `tasks`), solo se genera esa entidad.
   - Si un archivo de servicio ya existe y no se usa `--force`, se omite esa entidad.

2. **Registro** — `scripts/generators/registry/generate.ts`
   - Genera `lib/entities/registry.generated.ts` con una entrada por cada entidad del config (columnas, createFields, editFields, apiUrl, etc., inferidos del schema).
   - Siempre se regenera el archivo completo (no hay filtro por entidad).

4. **Sidebar** — `scripts/generators/sidebar/generate.ts`
   - Genera `components/organisms/Sidebar/sidebarNav.generated.ts` con la lista de ítems de navegación (label, href) por entidad, en el orden del config.
   - Siempre se regenera el archivo completo.

Si **cualquier paso falla** (exit code distinto de 0), sync termina y no ejecuta los siguientes. Así se evita dejar registro o sidebar actualizados sin un backend coherente.

## Requisitos previos

- `prisma-core.sync.config.json` en la raíz con un array `entities`.
- `prisma/schema.prisma` con los modelos referenciados en el config (p. ej. `Task`, `User`).
- Haber ejecutado al menos una vez `pnpm db:generate` (o `pnpm build`) para que exista el cliente de Prisma; los generadores no lo invocan.

## Dónde está definido

El script se ejecuta con:

```bash
pnpm sync   # → "sync": "tsx scripts/sync.ts" en package.json
```

El orquestador es `scripts/sync.ts`: lanza cada generador con `pnpm tsx scripts/generators/<nombre>/generate.ts` y comprueba el código de salida.
