# Referencia: prisma-core.sync.config.json

Archivo en la **raíz del proyecto** que define qué modelos de Prisma se exponen como entidades y con qué opciones. Es la entrada principal para el comando **sync** y para los generadores.

## Estructura

```json
{
  "entities": [
    {
      "model": "User",
      "entityKey": "users",
      "apiPath": "/api/v1/users",
      "title": "Usuarios",
      "createEnabled": true,
      "editEnabled": true,
      "deleteEnabled": true,
      "softDeleteField": "deleted"
    }
  ]
}
```

- **entities** (array, obligatorio): lista de entidades. Cada elemento es un objeto con los campos siguientes.

## Campos por entidad

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| **model** | string | Sí | Nombre del modelo en `prisma/schema.prisma` (p. ej. `Task`, `User`, `PrismaCoreAuditLog`). Debe existir en el schema. |
| **entityKey** | string | Sí | Identificador de la entidad en rutas y registro (p. ej. `tasks`, `users`, `audit-logs`). Usado en URLs como `/[entity]` y en `lib/db/{entityKey}.ts`. |
| **apiPath** | string | Sí | Ruta base de la API (p. ej. `/api/v1/users`). El generador de backend crea rutas bajo `app/api/v1/` según este path (sin el prefijo `/api/v1/`). |
| **title** | string | Sí | Título en la UI (menú, títulos de página, modales). |
| **createEnabled** | boolean | No | Si la entidad permite crear registros. Por defecto se asume `false` si no se indica. Cuando es `false`, el backend no exporta la función create ni la ruta POST. |
| **editEnabled** | boolean | No | Si permite editar. Cuando es `false`, el backend no exporta update ni la ruta PATCH en `[id]`. |
| **deleteEnabled** | boolean | No | Si permite eliminar. Cuando es `false`, el backend no exporta delete ni la ruta DELETE en `[id]`. |
| **softDeleteField** | string | No | Nombre del campo booleano en el modelo para soft delete (p. ej. `deleted`). Si está definido y `deleteEnabled` es true, el “borrado” hace update de este campo en lugar de delete físico y se registra acción `SOFT_DELETE` en el audit log. |

## Uso en los generadores

- **Backend:** usa `model` para leer campos del schema y generar el servicio y las rutas; usa `entityKey` para nombres de archivo; usa `createEnabled` / `editEnabled` / `deleteEnabled` para decidir qué funciones y rutas generar; usa `softDeleteField` para el bloque de soft delete.
- **Registro:** usa cada entrada para generar una entrada en `registry.generated.ts` (columnas, createFields, editFields, apiUrl, exportUrl, permisos).
- **Sidebar:** usa `entityKey` y `title` para generar los ítems del menú (href = `/{entityKey}`, label = `title`).

## Orden

El orden de las entidades en el array es el que se usa en el sidebar generado y en el registro generado. No afecta al orden de ejecución del generador de backend (que puede filtrar por una sola entidad con `pnpm sync <entityKey>`).

## Ejemplo completo

Ver el archivo actual en la raíz: `prisma-core.sync.config.json`. Incluye ejemplos con `createEnabled`/`editEnabled`/`deleteEnabled` en true y false, y una entidad con `softDeleteField`.
