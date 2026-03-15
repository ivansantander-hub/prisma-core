/**
 * Registro de entidades: una entrada por recurso (Prisma model o recurso API).
 * El mismo componente EntityCrudView usa este registro; un futuro CLI puede generarlo desde el schema.
 */

import { z } from "zod";
import type { EntityConfig } from "./types";
import { userCreateSchema, userUpdateSchema } from "./schemas";

const emptySchema = z.object({});

const dateTimeFormatter = (value: unknown) =>
  value ? new Date(value as string).toLocaleString() : "";

export const entityRegistry: Record<string, EntityConfig> = {
  users: {
    key: "users",
    title: "Usuarios",
    apiUrl: "/api/v1/users",
    exportUrl: "/api/v1/users/export",
    searchPlaceholder: "Buscar por email, nombre o rol…",
    createEnabled: true,
    editEnabled: true,
    deleteEnabled: true,
    createFields: [
      { name: "email", label: "Email", type: "email", required: true },
      { name: "name", label: "Nombre", type: "text" },
      {
        name: "role",
        label: "Rol",
        type: "select",
        required: true,
        options: { Admin: "Admin", Editor: "Editor", Viewer: "Viewer", Guest: "Guest" },
      },
    ],
    editFields: [
      { name: "name", label: "Nombre", type: "text" },
      {
        name: "role",
        label: "Rol",
        type: "select",
        options: { Admin: "Admin", Editor: "Editor", Viewer: "Viewer", Guest: "Guest" },
      },
    ],
    createSchema: userCreateSchema,
    updateSchema: userUpdateSchema,
    getDeleteLabel: (row) => {
      const name = row.name != null ? String(row.name) : "";
      const email = row.email != null ? String(row.email) : "";
      const id = row.id != null ? String(row.id) : "";
      return name ? `${name} (${email})` : email || id;
    },
    softDeleteField: "deleted",
    entityTypeForAudit: "User",
    columns: [
      { field: "id", headerName: "ID", width: 120 },
      { field: "email", headerName: "Email", flex: 1, minWidth: 200 },
      { field: "name", headerName: "Nombre", flex: 1, minWidth: 180 },
      { field: "role", headerName: "Rol", width: 120 },
      { field: "createdById", headerName: "Creado por", width: 120 },
      { field: "updatedById", headerName: "Actualizado por", width: 120 },
      {
        field: "createdAt",
        headerName: "Creado",
        width: 180,
        type: "dateTime",
        valueFormatter: dateTimeFormatter,
      },
      {
        field: "updatedAt",
        headerName: "Actualizado",
        width: 180,
        type: "dateTime",
        valueFormatter: dateTimeFormatter,
      },
      { field: "deleted", headerName: "Eliminado", width: 100 },
    ],
  },

  "audit-logs": {
    key: "audit-logs",
    title: "Audit logs",
    apiUrl: "/api/v1/audit-logs",
    exportUrl: "/api/v1/audit-logs/export",
    searchPlaceholder: "Buscar por acción, tipo entidad, ID…",
    createEnabled: false,
    editEnabled: false,
    deleteEnabled: false,
    createFields: [],
    editFields: [],
    createSchema: emptySchema,
    updateSchema: emptySchema,
    getDeleteLabel: () => "",
    columns: [
      { field: "id", headerName: "ID", width: 120 },
      { field: "action", headerName: "Acción", width: 100 },
      { field: "entityType", headerName: "Tipo entidad", width: 120 },
      { field: "entityId", headerName: "ID entidad", width: 120 },
      { field: "userId", headerName: "ID usuario", width: 120 },
      { field: "ip", headerName: "IP", width: 120 },
      {
        field: "createdAt",
        headerName: "Creado",
        width: 180,
        type: "dateTime",
        valueFormatter: dateTimeFormatter,
      },
    ],
  },

  grid: {
    key: "grid",
    title: "DataGrid (demo)",
    apiUrl: "/api/data",
    exportUrl: "/api/data/export",
    searchPlaceholder: "Buscar por nombre, email o rol…",
    createEnabled: false,
    editEnabled: false,
    deleteEnabled: false,
    createFields: [],
    editFields: [],
    createSchema: emptySchema,
    updateSchema: emptySchema,
    getDeleteLabel: () => "",
    columns: [
      { field: "id", headerName: "ID", width: 120 },
      { field: "name", headerName: "Nombre", flex: 1, minWidth: 180 },
      { field: "email", headerName: "Email", flex: 1, minWidth: 200 },
      { field: "role", headerName: "Rol", width: 120 },
      {
        field: "createdAt",
        headerName: "Creado",
        width: 180,
        type: "dateTime",
        valueFormatter: dateTimeFormatter,
      },
    ],
  },
};

export function getEntityConfig(entityKey: string): EntityConfig | null {
  return entityRegistry[entityKey] ?? null;
}

export function getEntityKeys(): string[] {
  return Object.keys(entityRegistry);
}
