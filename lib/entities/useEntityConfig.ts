"use client";

/**
 * Hook para obtener la config de una entidad (merge API + registry).
 * Usado por [entity] y view/[entity] para cargar columnas y flags desde prisma_core.
 */

import React from "react";
import type { GridColDef } from "@mui/x-data-grid-pro";
import type { EntityConfig } from "./types";
import { getEntityConfig } from "./registry";
import { getFieldSpecForColumn } from "./fieldSpecFromColumn";
import { isSystemAuditField } from "./constants";
import type { ColumnConfigDto } from "./configFromDb";

const dateTimeFormatter = (value: unknown) =>
  value ? new Date(value as string).toLocaleString() : "";

function dtoColumnsToGridColDefs(columns: ColumnConfigDto[]): GridColDef[] {
  return columns
    .filter((c) => c.visible)
    .sort((a, b) => a.position - b.position)
    .map((c) => {
      const col: GridColDef = {
        field: c.field,
        headerName: c.headerName,
        width: c.width ?? undefined,
        minWidth: c.minWidth ?? undefined,
        flex: c.flex ?? undefined,
        sortable: c.sortable,
        filterable: c.filterable,
      };
      if (c.type === "dateTime") {
        col.type = "dateTime";
        col.valueFormatter = (params: { value?: unknown }) => dateTimeFormatter(params?.value);
      }
      return col;
    });
}

export type EntityConfigResponse = {
  entityKey: string;
  title: string;
  apiUrl: string;
  exportUrl?: string | null;
  searchPlaceholder?: string | null;
  createEnabled: boolean;
  editEnabled: boolean;
  deleteEnabled: boolean;
  inlineEditEnabled?: boolean;
  softDeleteEnabled?: boolean;
  softDeleteField?: string | null;
  columns: ColumnConfigDto[];
};

function mergeApiResponseWithRegistry(
  response: EntityConfigResponse,
  entityKey: string
): EntityConfig | null {
  const registry = getEntityConfig(entityKey);
  if (!registry) return null;

  const editableColumns = response.columns
    .filter((c) => c.editable && !isSystemAuditField(c.field))
    .sort((a, b) => a.position - b.position);
  const editFields = editableColumns.map((c) =>
    getFieldSpecForColumn(c, registry)
  );
  const editableSet = new Set(editableColumns.map((c) => c.field));
  const createFields = Array.isArray(registry.createFields)
    ? registry.createFields.filter(
        (f) => editableSet.has(f.name) && !isSystemAuditField(f.name)
      )
    : registry.createFields;

  const columns = dtoColumnsToGridColDefs(response.columns);

  return {
    ...registry,
    key: response.entityKey,
    title: response.title,
    apiUrl: response.apiUrl,
    exportUrl: response.exportUrl ?? registry.exportUrl,
    searchPlaceholder: response.searchPlaceholder ?? registry.searchPlaceholder,
    createEnabled: response.createEnabled,
    editEnabled: response.editEnabled,
    deleteEnabled: response.deleteEnabled,
    inlineEditEnabled: response.inlineEditEnabled ?? false,
    softDeleteEnabled: response.softDeleteEnabled ?? !!registry.softDeleteField,
    softDeleteField: response.softDeleteField ?? registry.softDeleteField,
    columns: columns.length > 0 ? columns : registry.columns,
    createFields,
    editFields,
  };
}

export function useEntityConfig(entityKey: string | null) {
  const [config, setConfig] = React.useState<EntityConfig | null>(null);
  const [configColumns, setConfigColumns] = React.useState<ColumnConfigDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchConfig = React.useCallback(async () => {
    if (!entityKey) {
      setConfig(null);
      setConfigColumns([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/config/entities/${entityKey}`);
      if (!res.ok) {
        if (res.status === 404) {
          const fallback = getEntityConfig(entityKey);
          const builtColumns: ColumnConfigDto[] =
            fallback?.columns.map((c, i) => ({
              field: c.field,
              headerName: (c.headerName as string) ?? c.field,
              position: i,
              visible: true,
              editable: true,
              sortable: true,
              filterable: true,
              type: ("type" in c ? (c as { type?: string }).type : undefined) ?? null,
            })) ?? [];
          setConfigColumns(builtColumns);
          if (fallback) {
            const editFields = builtColumns
              .filter((c) => !isSystemAuditField(c.field))
              .map((c) => getFieldSpecForColumn(c, fallback));
            setConfig({ ...fallback, editFields });
          } else {
            setConfig(fallback);
          }
        } else {
          setError("Error al cargar configuración");
          setConfig(getEntityConfig(entityKey));
          setConfigColumns([]);
        }
        return;
      }
      const data = (await res.json()) as EntityConfigResponse;
      const merged = mergeApiResponseWithRegistry(data, entityKey);
      setConfig(merged ?? getEntityConfig(entityKey));
      setConfigColumns(data.columns ?? []);
    } catch {
      setError("Error de conexión");
      setConfig(entityKey ? getEntityConfig(entityKey) : null);
      setConfigColumns([]);
    } finally {
      setLoading(false);
    }
  }, [entityKey]);

  React.useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  return {
    config,
    configColumns,
    loading,
    error,
    refresh: fetchConfig,
  };
}
