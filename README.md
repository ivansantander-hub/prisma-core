# prisma-core-v2

Next.js 16 con App Router, MUI X Data Grid Pro y Atomic Design.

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

## MUI X Pro

Si usas Data Grid Pro en producción, configura la licencia:

```ts
import { LicenseInfo } from "@mui/x-license";
LicenseInfo.setLicenseKey("tu-licencia");
```

Puedes usar el trial: https://mui.com/r/x-license-trial
