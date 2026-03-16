# Referencia: generadores

Cuatro generadores se ejecutan en orden al correr **sync**. Cada uno es un script TypeScript en `scripts/generators/<nombre>/generate.ts`.

---

## 1. Generador Prune

**Ruta:** `scripts/generators/prune/generate.ts`  
**Documentación detallada:** `scripts/generators/prune/README.md`

Elimina entidades cuyo **modelo ya no existe** en `prisma/schema.prisma`.

### Entradas

- `prisma/schema.prisma` (nombres de modelos).
- `prisma-core.sync.config.json` (lista de entidades con `model` y `entityKey`).

### Acciones (por entidad a eliminar)

- Borra `lib/db/{entityKey}.ts`.
- Borra la carpeta `app/api/v1/{entityKey}/` y todo su contenido.
- Quita la entidad de `prisma-core.sync.config.json`.
- Borra en BD el registro en `prisma_core.entity_config` con ese `entityKey` (CASCADE elimina `column_config`). Si no hay `.env`, `DATABASE_URL` o cliente generado, se omite la BD.

Se ejecuta **siempre al inicio del sync** para que backend, registro y sidebar no vean entidades obsoletas.

---

## 2. Generador de backend

**Ruta:** `scripts/generators/backend/generate.ts`  
**Documentación detallada:** `scripts/generators/backend/README.md`

### Entradas

- `prisma-core.sync.config.json` (lista de entidades).
- `prisma/schema.prisma` (modelos y campos escalares: String, Int, Boolean, DateTime, etc.).

### Salidas (por entidad)

| Archivo | Descripción |
|---------|-------------|
| `lib/db/{entityKey}.ts` | Servicio con create/update/delete (según createEnabled/editEnabled/deleteEnabled), audit log en transacción, tipos Create/Update. Si la entidad tiene `softDeleteField` y deleteEnabled, delete hace update del campo. |
| `app/api/v1/{entityKey}/route.ts` | GET (listado con paginación, sort, filter, search) y, si createEnabled, POST (crear en transacción con getRequestContext). |
| `app/api/v1/{entityKey}/[id]/route.ts` | GET (uno por id), y si editEnabled PATCH, si deleteEnabled DELETE. Solo importa las funciones que el servicio exporta. |
| `app/api/v1/{entityKey}/export/route.ts` | GET export Excel (mismos parámetros de filtro/orden). |

### Comportamiento

- Por defecto **no sobrescribe** si ya existe `lib/db/{entityKey}.ts`. Usar `--force` para regenerar.
- Puede limitarse a una entidad: `pnpm tsx scripts/generators/backend/generate.ts tasks`.
- Sigue el patrón de users: transacciones ACID, auditoría en `PrismaCoreAuditLog`, códigos de error P2002 → 409, P2025 → 404, P1003 → 503.

---

## 3. Generador de registro

**Ruta:** `scripts/generators/registry/generate.ts`

### Entradas

- `prisma-core.sync.config.json`.
- `prisma/schema.prisma` (para leer campos de cada modelo).

### Salida

- **Un solo archivo:** `lib/entities/registry.generated.ts`

Exporta `entityRegistryGenerated: Record<string, EntityConfig>`. Cada clave es un `entityKey` del config. Para cada entidad se generan:

- **key**, **title**, **apiUrl**, **exportUrl**, **searchPlaceholder**
- **createEnabled**, **editEnabled**, **deleteEnabled**
- **createFields** / **editFields**: inferidos del schema (tipos text, email, number, select para boolean)
- **columns**: todas las propiedades del modelo (id, campos escalares, DateTime con valueFormatter)
- **createSchema** / **updateSchema**: `z.object({})` (emptySchema) para entidades generadas
- **getDeleteLabel**: `(row) => String(row?.id ?? row?.title ?? "")`
- **softDeleteField**, **entityTypeForAudit** cuando aplican

El archivo se **sobrescribe** en cada ejecución. Las entradas manuales en `lib/entities/registry.tsx` (users, audit-logs, grid) se fusionan después y tienen prioridad sobre las generadas.

---

## 4. Generador de sidebar

**Ruta:** `scripts/generators/sidebar/generate.ts`

### Entradas

- Solo `prisma-core.sync.config.json` (lista de entidades con `entityKey` y `title`).

### Salida

- **Un solo archivo:** `components/organisms/Sidebar/sidebarNav.generated.ts`

Exporta `entityNavItems`: array de `{ label, href }` en el orden del config (p. ej. `{ label: "Tareas", href: "/tasks" }`). El componente `Sidebar` importa este array y lo combina con el ítem estático “Dashboard” para construir el menú.

---

## Invocación por separado

Puedes ejecutar un generador sin pasar por sync:

```bash
pnpm tsx scripts/generators/prune/generate.ts
pnpm tsx scripts/generators/backend/generate.ts [entityKey] [--force]
pnpm tsx scripts/generators/registry/generate.ts
pnpm tsx scripts/generators/sidebar/generate.ts
```

Para tener backend, registro y sidebar alineados, se recomienda usar **pnpm sync**.
