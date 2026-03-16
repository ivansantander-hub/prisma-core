# Generador Prune

Elimina entidades cuyo **modelo ya no existe** en `prisma/schema.prisma`, para mantener el proyecto sincronizado cuando se borran modelos del schema.

## Qué hace

Para cada entidad en `prisma-core.sync.config.json` cuyo `model` no aparece en el schema:

1. **Archivos**
   - Borra `lib/db/{entityKey}.ts`
   - Borra la carpeta `app/api/v1/{entityKey}/` (y todo su contenido: `route.ts`, `[id]/route.ts`, `export/route.ts`, etc.)
2. **Config**
   - Quita la entidad de `prisma-core.sync.config.json`
3. **Base de datos**
   - Borra el registro en `prisma_core.entity_config` con ese `entityKey` (los `column_config` se eliminan por CASCADE)

Si no hay `.env`, `DATABASE_URL` o `generated/client`, solo se hace la limpieza de archivos y config (no se toca la BD).

## Cuándo se ejecuta

- Se ejecuta **al inicio del sync** (`pnpm sync`), antes de Backend, Registro y Sidebar.
- Así los demás generadores solo ven entidades que siguen en el schema.

## Uso manual

```bash
pnpm tsx scripts/generators/prune/generate.ts
```

Desde la raíz del proyecto. Si no hay entidades que eliminar, imprime un mensaje y termina sin errores.
