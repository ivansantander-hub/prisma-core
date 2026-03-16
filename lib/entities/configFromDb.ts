/**
 * Configuración de entidades desde prisma_core (DB).
 * Si no hay fila en DB, se usa el registry como fallback.
 */

import type { EntityConfig } from "./types";
import type { GridColDef } from "@mui/x-data-grid-pro";
import { getEntityConfig, getEntityKeys } from "./registry";
import { getFieldSpecForColumn } from "./fieldSpecFromColumn";
import { isSystemAuditField } from "./constants";
import { prisma } from "@/lib/db";

const dateTimeFormatter = (value: unknown) =>
  value ? new Date(value as string).toLocaleString() : "";

export type ColumnConfigDto = {
  field: string;
  headerName: string;
  width?: number;
  minWidth?: number;
  flex?: number;
  position: number;
  visible: boolean;
  editable: boolean;
  sortable: boolean;
  filterable: boolean;
  type?: string | null;
};

export type EntityConfigDto = {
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
  createFields: unknown;
  editFields: unknown;
  columns: ColumnConfigDto[];
};

function columnConfigToGridColDef(c: ColumnConfigDto): GridColDef {
  const col: GridColDef = {
    field: c.field,
    headerName: c.headerName,
    width: c.width ?? undefined,
    minWidth: c.minWidth ?? undefined,
    flex: c.flex ?? undefined,
    sortable: c.sortable,
    filterable: c.filterable,
    type: c.type === "dateTime" ? "dateTime" : undefined,
  };
  if (c.type === "dateTime") {
    col.valueFormatter = (params: { value?: unknown }) => dateTimeFormatter(params?.value);
  }
  return col;
}

/**
 * Obtiene la config de una entidad desde DB (con columnas ordenadas por position).
 * Si no existe en DB, devuelve null.
 */
export async function getEntityConfigFromDb(
  entityKey: string
): Promise<EntityConfigDto | null> {
  const entity = await prisma.prismaCoreEntityConfig.findUnique({
    where: { entityKey },
    include: {
      columns: { orderBy: { position: "asc" } },
    },
  });
  if (!entity) return null;

  const columns: ColumnConfigDto[] = entity.columns.map((col) => ({
    field: col.field,
    headerName: col.headerName,
    width: col.width ?? undefined,
    minWidth: col.minWidth ?? undefined,
    flex: col.flex ?? undefined,
    position: col.position,
    visible: col.visible,
    editable: col.editable,
    sortable: col.sortable,
    filterable: col.filterable,
    type: col.type,
  }));

  return {
    entityKey: entity.entityKey,
    title: entity.title,
    apiUrl: entity.apiUrl,
    exportUrl: entity.exportUrl,
    searchPlaceholder: entity.searchPlaceholder,
    createEnabled: entity.createEnabled,
    editEnabled: entity.editEnabled,
    deleteEnabled: entity.deleteEnabled,
    inlineEditEnabled: entity.inlineEditEnabled,
    softDeleteEnabled: entity.softDeleteEnabled,
    softDeleteField: entity.softDeleteField,
    createFields: entity.createFields,
    editFields: entity.editFields,
    columns,
  };
}

/**
 * Lista todas las entidades que tienen config en DB o que existen en el registry.
 */
export async function listEntityConfigKeys(): Promise<string[]> {
  const fromDb = await prisma.prismaCoreEntityConfig.findMany({
    select: { entityKey: true },
    orderBy: { sortOrder: "asc" },
  });
  const keys = fromDb.map((r) => r.entityKey);
  const registryKeys = getEntityKeys();
  const combined = new Set([...keys, ...registryKeys]);
  return Array.from(combined);
}

/**
 * Crea la configuración de entidad y columnas en DB desde el registry si no existe.
 * Útil cuando el usuario guarda en el modal de config sin haber ejecutado el seed.
 */
export async function ensureEntityConfigFromRegistry(
  entityKey: string
): Promise<{ id: string } | null> {
  const existing = await prisma.prismaCoreEntityConfig.findUnique({
    where: { entityKey },
    select: { id: true },
  });
  if (existing) return existing;

  const registry = getEntityConfig(entityKey);
  if (!registry) return null;

  const created = await prisma.prismaCoreEntityConfig.create({
    data: {
      entityKey,
      title: registry.title,
      apiUrl: registry.apiUrl,
      exportUrl: registry.exportUrl ?? null,
      searchPlaceholder: registry.searchPlaceholder ?? null,
      createEnabled: registry.createEnabled,
      editEnabled: registry.editEnabled,
      deleteEnabled: registry.deleteEnabled,
      softDeleteEnabled: false,
      softDeleteField: registry.softDeleteField ?? null,
      createFields: registry.createFields as object,
      editFields: registry.editFields as object,
      sortOrder: 0,
    },
  });

  const cols = registry.columns as Array<{ field: string; headerName?: string; width?: number; minWidth?: number; flex?: number; type?: string }>;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    await prisma.prismaCoreColumnConfig.create({
      data: {
        entityKey,
        entityConfigId: created.id,
        field: c.field,
        headerName: (c.headerName as string) ?? c.field,
        width: c.width ?? null,
        minWidth: c.minWidth ?? null,
        flex: c.flex ?? null,
        position: i,
        visible: true,
        editable: true,
        sortable: true,
        filterable: true,
        type: c.type ?? null,
      },
    });
  }
  return { id: created.id };
}

/**
 * Merge: config desde DB (si existe) con registry (schema, getDeleteLabel).
 * Devuelve EntityConfig listo para EntityCrudView: columnas con visible/orden,
 * editFields filtrado por columnas editables.
 */
export function mergeEntityConfigWithRegistry(
  dto: EntityConfigDto | null,
  entityKey: string
): EntityConfig | null {
  const registryConfig = getEntityConfig(entityKey);
  if (!registryConfig) return null;

  if (!dto) return registryConfig;

  const columnsFromDto = dto.columns
    .filter((c) => c.visible)
    .sort((a, b) => a.position - b.position)
    .map(columnConfigToGridColDef);

  const editableColumns = dto.columns
    .filter((c) => c.editable && !isSystemAuditField(c.field))
    .sort((a, b) => a.position - b.position);
  const editFields = editableColumns.map((c) =>
    getFieldSpecForColumn(c, registryConfig)
  );
  const editableFieldSet = new Set(editableColumns.map((c) => c.field));
  const createFields = Array.isArray(registryConfig.createFields)
    ? registryConfig.createFields.filter(
        (f) => editableFieldSet.has(f.name) && !isSystemAuditField(f.name)
      )
    : registryConfig.createFields;

  return {
    ...registryConfig,
    key: dto.entityKey,
    title: dto.title,
    apiUrl: dto.apiUrl,
    exportUrl: dto.exportUrl ?? registryConfig.exportUrl,
    searchPlaceholder: dto.searchPlaceholder ?? registryConfig.searchPlaceholder,
    createEnabled: dto.createEnabled,
    editEnabled: dto.editEnabled,
    deleteEnabled: dto.deleteEnabled,
    inlineEditEnabled: dto.inlineEditEnabled ?? false,
    softDeleteEnabled: dto.softDeleteEnabled ?? !!registryConfig.softDeleteField,
    softDeleteField: dto.softDeleteField ?? registryConfig.softDeleteField,
    columns: columnsFromDto.length > 0 ? columnsFromDto : registryConfig.columns,
    createFields,
    editFields,
  };
}
