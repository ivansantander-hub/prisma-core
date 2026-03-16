# Generador de navegación del sidebar

Genera `components/organisms/Sidebar/sidebarNav.generated.ts` con la lista de entidades (label, href) desde `prisma-core.sync.config.json`.

Se invoca automáticamente con `pnpm sync` después del registro.

## Uso

```bash
pnpm tsx scripts/generators/sidebar/generate.ts
```

O como parte de sync:

```bash
pnpm sync
```
