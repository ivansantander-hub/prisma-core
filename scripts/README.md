# Scripts

Documentación completa del sistema y del sync: **[../docs/](../docs/)**.

## Sync (recomendado)

Un solo comando que genera backend, registro de entidades y navegación del sidebar desde `prisma-core.sync.config.json` y el schema de Prisma:

```bash
pnpm sync
```

O solo una entidad:

```bash
pnpm sync tasks
```

Con `--force` se regeneran archivos existentes.

**Orden de ejecución:**

1. **Backend** (`scripts/generators/backend/`) — Servicios `lib/db/{entityKey}.ts` y rutas `app/api/v1/{entityKey}/` (list, [id], export).
2. **Registro** (`scripts/generators/registry/`) — `lib/entities/registry.generated.ts` con la config de cada entidad (columnas, formularios, API URLs). Las entradas manuales en `registry.tsx` tienen prioridad.
3. **Sidebar** (`scripts/generators/sidebar/`) — `components/organisms/Sidebar/sidebarNav.generated.ts` con los ítems de navegación por entidad.

Si el backend falla, no se ejecutan registro ni sidebar. Así se garantiza que las páginas y el menú solo se actualizan cuando el backend se ha generado bien.

## Generadores por separado

- **Backend**: `pnpm tsx scripts/generators/backend/generate.ts [entityKey] [--force]` — Ver [generators/backend/README.md](generators/backend/README.md).
- **Registro**: `pnpm tsx scripts/generators/registry/generate.ts`
- **Sidebar**: `pnpm tsx scripts/generators/sidebar/generate.ts`

Requieren `prisma-core.sync.config.json` en la raíz y `prisma/schema.prisma` con los modelos.
