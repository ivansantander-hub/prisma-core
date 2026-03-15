# Capa de datos (ACID y concurrencia)

## Multi-schema y tablas núcleo

- **Schema `public`**: entidades de negocio (p. ej. `User`).
- **Schema `prisma_core`**: núcleo del sistema, separado del resto:
  - **audit_log** (modelo `PrismaCoreAuditLog`): logs de auditoría.
  - **entity_config** (`PrismaCoreEntityConfig`): configuración persistente de entidades (registry).
  - **column_config** (`PrismaCoreColumnConfig`): configuración de columnas por entidad (orden, visible, ancho).

Seed por defecto (solo inserta si no existe): `pnpm prisma db seed`. No sobrescribe config previa del usuario.

## ACID

Todas las mutaciones que modifican datos (crear/actualizar/eliminar usuario y su audit log) se ejecutan dentro de **una sola transacción** (`runInTransaction` en `transaction.ts`).

| Requisito   | Cómo se cumple |
|------------|-----------------|
| **Atomicidad** | Si cualquier paso de la tx falla, se hace rollback completo (p. ej. usuario + audit log no se guardan a medias). |
| **Consistencia** | Constraints del schema (unique en `email`, etc.) se validan en la DB. Errores P2002 (unique) y P2025 (not found) se traducen a 409 y 404 en la API. |
| **Aislamiento** | Nivel por defecto de PostgreSQL (Read Committed). Dos updates concurrentes al mismo registro: el último commit gana. |
| **Durabilidad** | PostgreSQL persiste al hacer commit; no se pierde por fallos del proceso. |

## Concurrencia

- **Una instancia de Prisma por proceso** (singleton en `index.ts`), evita conexiones duplicadas en dev.
- **Transacciones** agrupan operaciones lógicas (p. ej. `createUser` = insert User + insert AuditLog en la misma tx).
- **Sin bloqueo optimista**: no hay campo `version` en los modelos. Si dos usuarios editan el mismo registro a la vez, el último update sobrescribe. Para evitar sobrescrituras silenciosas se puede añadir un campo `version` y hacer `update ... WHERE id = ? AND version = ?`.

## Dónde se usa la transacción

- `POST /api/v1/users` → `createUser(tx, ...)` dentro de `runInTransaction`.
- `PATCH /api/v1/users/:id` → `updateUser(tx, ...)` dentro de `runInTransaction`.
- `DELETE /api/v1/users/:id` → `deleteUser(tx, ...)` dentro de `runInTransaction`.

Las lecturas (GET list, GET by id) no usan transacción; las escrituras sí.
