# Generador de backend por entidad

Genera el backend de una entidad siguiendo el **patrón de users**: transacciones ACID, auditoría, `runInTransaction`, `getRequestContext`.

## Salida

Para cada entidad (definida en `prisma-core.sync.config.json`):

- `lib/db/{entityKey}.ts` — Servicio: create/update/delete + audit log en transacción
- `app/api/v1/{entityKey}/route.ts` — GET (list + paginación) y POST (crear)
- `app/api/v1/{entityKey}/[id]/route.ts` — GET uno, PATCH, DELETE
- `app/api/v1/{entityKey}/export/route.ts` — GET export Excel

## Uso

**Recomendado:** usar el comando único que ejecuta backend + registro + sidebar:

```bash
pnpm sync
pnpm sync tasks     # solo una entidad
pnpm sync --force   # regenerar existentes
```

Solo backend (invocado también por `pnpm sync`):

```bash
pnpm tsx scripts/generators/backend/generate.ts
pnpm tsx scripts/generators/backend/generate.ts tasks
```

Por defecto no sobrescribe archivos existentes (p. ej. `users`). Usar `--force` para regenerar.

## Requisitos

- `prisma-core.sync.config.json` en la raíz con la lista de entidades
- `prisma/schema.prisma` con los modelos y campos escalares
- `prisma generate` ya ejecutado

## Estándares

- **ACID**: mutaciones dentro de `runInTransaction(tx => ...)`.
- **Auditoría**: cada create/update/delete registra en `PrismaCoreAuditLog` (oldValues/newValues, ip, userAgent).
- **Concurrencia**: mismo manejo de errores que users (P2002 → 409, P2025 → 404, P1003 → 503).
- **Soft delete**: si la entidad tiene `softDeleteField` en config, delete hace update del campo en lugar de borrar y registra SOFT_DELETE.
