# Generador de registro de entidades

Genera `lib/entities/registry.generated.ts` desde `prisma-core.sync.config.json` y `prisma/schema.prisma`.

Se invoca automáticamente con `pnpm sync` después del backend. Las entradas manuales en `registry.tsx` (users, audit-logs, grid) tienen prioridad sobre las generadas.

## Uso

```bash
pnpm tsx scripts/generators/registry/generate.ts
```

O como parte de sync:

```bash
pnpm sync
```
