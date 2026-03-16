# prisma-core-v2

Next.js 16 con App Router, MUI X Data Grid Pro y Atomic Design. CRUD genérico por entidad generado desde el schema de Prisma y un único comando **sync**.

## Documentación

- **[docs/](docs/)** — Cómo funciona el sistema, el comando sync, la configuración y los generadores.
- **Añadir una entidad:** [docs/04-how-to-add-entity.md](docs/04-how-to-add-entity.md).
- **Sync (backend + registro + sidebar):** `pnpm sync` — ver [docs/01-sync.md](docs/01-sync.md).

## Requisitos

- Node 18+
- **pnpm** (gestor de paquetes del proyecto)

## Comandos

```bash
pnpm install   # instalar dependencias
pnpm dev       # desarrollo (Turbopack) — http://localhost:3000
pnpm build     # build de producción
pnpm start     # servir build
pnpm lint      # ESLint
pnpm sync      # generar backend + registro + sidebar desde schema y prisma-core.sync.config.json
```

## Dark / Light mode

El front usa **modo claro y oscuro por defecto**:

- **Preferencia del sistema:** si no hay valor guardado, se usa `prefers-color-scheme` (light/dark).
- **Toggle:** en la barra superior (AppBar) hay un botón para alternar entre claro y oscuro. La elección se guarda en `localStorage` (`prisma-core-v2-color-mode`).
- **Sin parpadeo:** un script inline en `<head>` aplica el tema antes del primer pintado para evitar flash.
- **Atomic Design:** quarks (`quarks/theme.ts`) definen la clave y tipos; `ColorModeContext` expone `preference`, `resolvedMode`, `setPreference`, `toggleMode`; molécula `ThemeModeToggle`; organismo `AppBar` incluye el toggle.

## DataGrid server-side

- **Ruta:** [/grid](/grid) — DataGrid Pro con paginación, orden, filtros y búsqueda en el servidor.
- **Atomic Design:**
  - **Atoms:** `DataGridContainer`
  - **Molecules:** `DataGridToolbar` (búsqueda con debounce)
  - **Organisms:** `ServerDataGrid` (DataGrid Pro + `dataSource` que llama al API)
- **API:** `GET /api/data?page=&pageSize=&sort=&filter=&search=` → `{ rows, rowCount }`

## Backend (Prisma + PostgreSQL)

- **ORM:** Prisma (última versión). Cliente singleton en `lib/db`, transacciones ACID en `lib/db/transaction`, servicios replicables en `lib/db/users` y `lib/db/audit`.
- **Base de datos:** PostgreSQL. URL en `.env`: `DATABASE_URL="postgresql://postgres:admin@localhost:5432/prisma_core_v2"`.
- **Migraciones:**
  ```bash
  pnpm db:generate   # generar cliente
  pnpm db:migrate    # crear/aplicar migraciones (dev)
  pnpm db:migrate:deploy  # aplicar en producción
  pnpm db:studio     # UI para la BD
  ```
- **Modelos iniciales:**
  - **User:** id, email, name, role, createdAt, updatedAt.
  - **AuditLog (maestro):** id, action, entityType, entityId, userId, metadata, ip, userAgent, createdAt. Pensado para middleware que registre la actividad del backend.
- **APIs (replicables):**
  - `GET/POST /api/v1/users` — listar y crear usuarios (POST en transacción + audit).
  - `GET/PATCH/DELETE /api/v1/users/[id]`.
  - `GET /api/v1/audit-logs` — listado server-side para DataGrid (page, pageSize, sort, filter, search).
  - `GET /api/v1/audit-logs/export` — exportación Excel con los mismos filtros.
- **Entidades genéricas (CRUD):** Una sola capa reutilizable para todas las entidades. La ruta dinámica `/[entity]` (ej. `/users`, `/tasks`, `/audit-logs`) usa el **registro de entidades** (`lib/entities/registry`) y los mismos componentes (DataGrid, modales crear/editar/borrar). Cada entidad se define por **config** (columnas, API URL, formularios). El comando **`pnpm sync`** lee `prisma-core.sync.config.json` y el schema de Prisma y genera: (1) backend por entidad (servicios + rutas API), (2) registro generado (`registry.generated.ts`), (3) ítems del menú lateral. Ver [docs/](docs/) para cómo funciona y cómo añadir entidades.

## MUI X Pro

La licencia se configura con `NEXT_PUBLIC_MUI_X_LICENSE_KEY` en `.env`. Si en desarrollo aparece **"Expired license key"**:

- **Opción A (recomendada):** Renovar la licencia en [mui.com/r/x-get-license](https://mui.com/r/x-get-license) y actualizar la clave en `.env`.
- **Opción B:** En producción la licencia anual es perpetua. Para trabajar en local sin error, ejecuta la app en modo producción:
  ```bash
  pnpm run dev:prod   # build + next start → http://localhost:3000 sin error de licencia
  ```
  (No tendrás hot reload; tras cambiar código hay que volver a ejecutar `pnpm run dev:prod`.)

Trial: https://mui.com/r/x-license-trial
