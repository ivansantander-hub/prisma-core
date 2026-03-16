/**
 * Tipos para entidades genéricas (CRUD + DataGrid).
 * Un solo conjunto de componentes sirve para cualquier entidad del schema.
 * Pensado para que un CLI pueda generar configs desde Prisma.
 */

import type { GridColDef } from "@mui/x-data-grid-pro";
import type { z } from "zod";

export type FormFieldType = "text" | "email" | "number" | "select";

export interface FormFieldDef {
  name: string;
  label: string;
  type: FormFieldType;
  required?: boolean;
  disabled?: boolean;
  /** Para type "select": { value: label } */
  options?: Record<string, string>;
}

export interface EntityConfig<TCreate = unknown, TUpdate = unknown> {
  /** Clave única (slug en URL), ej: "users", "audit-logs", "grid" */
  key: string;
  /** Título en UI */
  title: string;
  /** GET/POST listado y crear */
  apiUrl: string;
  /** GET export Excel (opcional) */
  exportUrl?: string;
  /** Placeholder del buscador */
  searchPlaceholder?: string;
  /** Columnas del DataGrid (sin columna acciones; se añade si edit/delete) */
  columns: GridColDef[];
  createEnabled: boolean;
  editEnabled: boolean;
  deleteEnabled: boolean;
  /** Campos del formulario crear (orden y tipo) */
  createFields: FormFieldDef[];
  /** Campos del formulario editar (sublista; los no listados readonly o ocultos) */
  editFields: FormFieldDef[];
  /** Zod: validación del payload crear */
  createSchema: z.ZodType<TCreate>;
  /** Zod: validación del payload actualizar (parcial) */
  updateSchema: z.ZodType<TUpdate>;
  /** Para confirmación de borrado: ej. (row) => row.email ?? row.id */
  getDeleteLabel: (row: Record<string, unknown>) => string;
  /** Activado desde el modal de config: editar en celda/fila (inline) en la grilla. */
  inlineEditEnabled?: boolean;
  /** Si true, eliminar pone deleted=true en lugar de borrar. */
  softDeleteEnabled?: boolean;
  /** Nombre del campo booleano (ej. "deleted"). Debe existir en el modelo. */
  softDeleteField?: string;
  /** Tipo de entidad para audit log (ej. "User"). Si existe, se muestra botón Historial en acciones. */
  entityTypeForAudit?: string;
  /** A nivel fila: si la fila es editable inline. Por defecto todas las filas editables. Ej: (row) => row.deleted !== true */
  isRowInlineEditable?: (row: Record<string, unknown>) => boolean;
}

export type EntityKey = string;
