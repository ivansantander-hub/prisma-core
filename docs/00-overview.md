# Visión general del sistema

Este documento explica qué hace el proyecto y cómo encajan el schema de Prisma, la configuración de entidades y los generadores.

## Qué es prisma-core-v2

Aplicación Next.js (App Router) que ofrece un **CRUD genérico por entidad**: una sola capa de UI (DataGrid, modales de crear/editar/borrar) y APIs REST generadas a partir del **schema de Prisma** y de un **archivo de configuración** (`prisma-core.sync.config.json`).

- **Backend:** servicios y rutas API por entidad (listado, crear, obtener uno, actualizar, eliminar, export Excel), con transacciones ACID y auditoría.
- **Frontend:** registro de entidades que define columnas, formularios y URLs; rutas dinámicas `/[entity]` (p. ej. `/users`, `/tasks`) y menú lateral generado desde la misma configuración.

No hace falta escribir a mano servicios ni páginas por cada entidad: se definen el modelo en Prisma y la entidad en el config, y un **comando único (sync)** genera backend, registro y navegación.

## Flujo de datos

```
prisma/schema.prisma     →  Modelos y campos (Task, User, PrismaCoreAuditLog, …)
         +
prisma-core.sync.config.json  →  Qué entidades exponer (entityKey, title, createEnabled, …)
         │
         ▼
      pnpm sync
         │
         ├── 1. Generador backend   →  lib/db/{entityKey}.ts  +  app/api/v1/{entityKey}/*
         ├── 2. Generador registro  →  lib/entities/registry.generated.ts
         └── 3. Generador sidebar   →  components/.../Sidebar/sidebarNav.generated.ts
         │
         ▼
UI: /[entity] usa registry + ServerDataGrid + EntityCreateModal/Edit/Delete
    Sidebar muestra ítems desde sidebarNav.generated (Usuarios, Audit logs, Tareas, …)
```

- El **schema** es la fuente de verdad para modelos y tipos.
- El **config** decide qué modelos se exponen como entidades y con qué permisos (crear, editar, borrar) y opciones (soft delete, etc.).
- **Sync** lee ambos y escribe los archivos generados. Si el backend falla, no se ejecutan registro ni sidebar.

## Registro de entidades: generado vs manual

El **registro** (`lib/entities/registry.tsx`) es lo que usa la UI para saber columnas, formularios, API URL y permisos de cada entidad.

- **Generado:** `registry.generated.ts` contiene una entrada por cada entidad del config que tenga modelo en el schema (columnas y campos de formulario inferidos del schema).
- **Manual:** en `registry.tsx` se definen entradas “a mano” (p. ej. `users`, `audit-logs`, `grid`) con schemas Zod propios, etiquetas y opciones. Esas entradas **tienen prioridad** sobre las generadas: al mergear, el registro manual sobrescribe el generado para las mismas claves.

Así puedes tener entidades 100 % generadas (p. ej. `tasks`) y otras con lógica y validación custom (p. ej. `users` con roles y email único).

## Cómo se usa en la UI

- **Ruta dinámica** `app/[entity]/page.tsx`: según el segmento (`/users`, `/tasks`, …) carga la config de esa entidad desde el registro y renderiza `EntityCrudView`.
- **EntityCrudView** usa `config.apiUrl`, `config.columns`, `config.createFields` / `editFields`, etc., para el DataGrid, la búsqueda, el botón “Crear” y los modales. Las peticiones van a las rutas API generadas.
- **Sidebar:** los ítems de entidades vienen de `sidebarNav.generated.ts` (label y href por entidad del config). El orden es el del config.

## Resumen

| Elemento | Función |
|-----------|--------|
| `prisma/schema.prisma` | Modelos y campos (fuente de verdad para tipos y BD). |
| `prisma-core.sync.config.json` | Lista de entidades a exponer y opciones (create/edit/delete, soft delete, título, apiPath). |
| `pnpm sync` | Ejecuta en orden: backend → registro → sidebar. Si falla un paso, no sigue. |
| Generador backend | Escribe servicios y rutas API por entidad (patrón users: transacción + auditoría). |
| Generador registro | Escribe `registry.generated.ts` (columnas y formularios desde schema). |
| Generador sidebar | Escribe `sidebarNav.generated.ts` (ítems del menú por entidad). |
| Registro final | `registry.generated` + registro manual; el manual gana en conflicto. |
