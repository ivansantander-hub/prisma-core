# Cómo añadir una nueva entidad

Guía paso a paso para exponer un nuevo modelo de Prisma como entidad con backend, listado, formularios y entrada en el menú.

## 1. Definir el modelo en Prisma

En `prisma/schema.prisma` añade o ajusta el modelo. Solo se usan campos **escalares** (String, Int, Float, Boolean, DateTime, Json, etc.) para generar columnas y formularios; las relaciones no se incluyen en el generador.

Ejemplo:

```prisma
model Task {
  id          String   @id @default(cuid())
  title       String
  description String?
  done        Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([createdAt])
  @@schema("public")
}
```

Luego:

```bash
pnpm db:generate
pnpm db:migrate   # si cambiaste el schema
```

## 2. Añadir la entidad al config

Edita `prisma-core.sync.config.json` y agrega un objeto al array `entities`:

```json
{
  "model": "Task",
  "entityKey": "tasks",
  "apiPath": "/api/v1/tasks",
  "title": "Tareas",
  "createEnabled": true,
  "editEnabled": true,
  "deleteEnabled": true
}
```

- **model:** debe coincidir con el nombre del modelo en el schema.
- **entityKey:** slug para la URL (p. ej. `/tasks`) y nombre del servicio `lib/db/tasks.ts`.
- **apiPath:** ruta base de la API; el backend se genera bajo `app/api/v1/` según este path.
- **title:** lo que verás en el menú y en los títulos.
- **createEnabled / editEnabled / deleteEnabled:** según si quieres permitir crear, editar o eliminar. Si pones `false`, el backend no generará esas funciones ni rutas.

Opcional: si el modelo tiene un campo de soft delete (p. ej. `deleted Boolean`):

```json
"softDeleteField": "deleted"
```

## 3. Ejecutar sync

Desde la raíz:

```bash
pnpm sync
```

Si la entidad ya existía y quieres regenerar sus archivos:

```bash
pnpm sync tasks --force
```

Comprueba que no haya errores. Sync hace en orden: backend → registro → sidebar.

## 4. Comprobar el resultado

- **Backend:** existen `lib/db/tasks.ts` y `app/api/v1/tasks/route.ts`, `app/api/v1/tasks/[id]/route.ts`, `app/api/v1/tasks/export/route.ts`.
- **Registro:** en `lib/entities/registry.generated.ts` hay una entrada `tasks` con columnas y createFields/editFields. Si no tienes entrada manual para `tasks` en `registry.tsx`, esa será la que use la UI.
- **Sidebar:** en `sidebarNav.generated.ts` aparece un ítem con label “Tareas” y href “/tasks”.
- **UI:** abre `/tasks` en el navegador; deberías ver el listado, búsqueda, botón Crear (si createEnabled) y modales de edición/borrado según permisos.

## 5. Entidad con configuración manual (opcional)

Si quieres validación Zod propia, etiquetas distintas o columnas a mano (p. ej. como en users), define la entidad en el **registro manual** dentro de `lib/entities/registry.tsx` (objeto `entityRegistryManual`). Esa entrada tendrá prioridad sobre la generada para el mismo `entityKey`. Sigue incluyendo la entidad en `prisma-core.sync.config.json` para que el backend y el sidebar se generen; solo la parte de “config de UI” la controlas tú en el registro manual.

## Resumen de archivos tocados

| Paso | Archivo |
|------|---------|
| Modelo | `prisma/schema.prisma` |
| Config | `prisma-core.sync.config.json` |
| Generados por sync | `lib/db/tasks.ts`, `app/api/v1/tasks/*`, `lib/entities/registry.generated.ts`, `components/.../Sidebar/sidebarNav.generated.ts` |

No es necesario tocar rutas ni componentes de la UI: la ruta dinámica `/[entity]` y el Sidebar usan el registro y el nav generados.
