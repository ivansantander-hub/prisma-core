/**
 * Registro de entidades generado por scripts/generators/registry/generate.ts.
 * No editar a mano; se sobrescribe con pnpm sync.
 */

import { z } from "zod";
import type { EntityConfig } from "./types";

const emptySchema = z.object({});
const dateTimeFormatter = (value: unknown) =>
  value ? new Date(value as string).toLocaleString() : "";

export const entityRegistryGenerated: Record<string, EntityConfig> = {
  "users": {
    key: "users",
    title: "Usuarios",
    apiUrl: "/api/v1/users",
    exportUrl: "/api/v1/users/export",
    searchPlaceholder: "Buscar usuarios…",
    createEnabled: true,
    editEnabled: true,
    deleteEnabled: true,
    createFields: [      { name: "email", label: "Email", type: "email", required: true },
      { name: "name", label: "Name", type: "text" },
      { name: "role", label: "Role", type: "text" }],
    editFields: [      { name: "email", label: "Email", type: "email" },
      { name: "name", label: "Name", type: "text" },
      { name: "role", label: "Role", type: "text" }],
    createSchema: emptySchema,
    updateSchema: emptySchema,
    getDeleteLabel: (row) => String(row?.id ?? row?.title ?? ""),
    columns: [      { field: "id", headerName: "Id", width: 120 },
      { field: "email", headerName: "Email", width: 150 },
      { field: "name", headerName: "Name", width: 150 },
      { field: "role", headerName: "Role", width: 150 },
      { field: "createdAt", headerName: "Created At", width: 180, type: "dateTime", valueFormatter: dateTimeFormatter },
      { field: "updatedAt", headerName: "Updated At", width: 180, type: "dateTime", valueFormatter: dateTimeFormatter },
      { field: "createdById", headerName: "Created By Id", width: 150 },
      { field: "updatedById", headerName: "Updated By Id", width: 150 },
      { field: "deleted", headerName: "Deleted", width: 150 }],
    softDeleteField: "deleted",
    entityTypeForAudit: "User",
  },
  "audit-logs": {
    key: "audit-logs",
    title: "Audit logs",
    apiUrl: "/api/v1/audit-logs",
    exportUrl: "/api/v1/audit-logs/export",
    searchPlaceholder: "Buscar audit logs…",
    createEnabled: false,
    editEnabled: false,
    deleteEnabled: false,
    createFields: [      { name: "action", label: "Action", type: "text", required: true },
      { name: "entityType", label: "Entity Type", type: "text" },
      { name: "entityId", label: "Entity Id", type: "text" },
      { name: "userId", label: "User Id", type: "text" },
      { name: "oldValues", label: "Old Values", type: "text" },
      { name: "newValues", label: "New Values", type: "text" },
      { name: "metadata", label: "Metadata", type: "text" },
      { name: "ip", label: "Ip", type: "text" },
      { name: "userAgent", label: "User Agent", type: "text" }],
    editFields: [      { name: "action", label: "Action", type: "text" },
      { name: "entityType", label: "Entity Type", type: "text" },
      { name: "entityId", label: "Entity Id", type: "text" },
      { name: "userId", label: "User Id", type: "text" },
      { name: "oldValues", label: "Old Values", type: "text" },
      { name: "newValues", label: "New Values", type: "text" },
      { name: "metadata", label: "Metadata", type: "text" },
      { name: "ip", label: "Ip", type: "text" },
      { name: "userAgent", label: "User Agent", type: "text" }],
    createSchema: emptySchema,
    updateSchema: emptySchema,
    getDeleteLabel: (row) => String(row?.id ?? row?.title ?? ""),
    columns: [      { field: "id", headerName: "Id", width: 120 },
      { field: "action", headerName: "Action", width: 150 },
      { field: "entityType", headerName: "Entity Type", width: 150 },
      { field: "entityId", headerName: "Entity Id", width: 150 },
      { field: "userId", headerName: "User Id", width: 150 },
      { field: "oldValues", headerName: "Old Values", width: 150 },
      { field: "newValues", headerName: "New Values", width: 150 },
      { field: "metadata", headerName: "Metadata", width: 150 },
      { field: "ip", headerName: "Ip", width: 150 },
      { field: "userAgent", headerName: "User Agent", width: 150 },
      { field: "createdAt", headerName: "Created At", width: 180, type: "dateTime", valueFormatter: dateTimeFormatter }],
    entityTypeForAudit: "PrismaCoreAuditLog",
  }
};
