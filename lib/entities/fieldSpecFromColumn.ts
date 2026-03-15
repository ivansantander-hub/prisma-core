/**
 * Obtiene la definición de campo para formularios (crear/editar) a partir de
 * una columna editable y el registry. Si el campo está en editFields o createFields
 * del registry se usan tipo/opciones/label de ahí; si no, se derivan de la columna.
 */

import type { EntityConfig, FormFieldDef } from "./types";

export type ColumnLike = {
  field: string;
  headerName: string;
  type?: string | null;
};

export function getFieldSpecForColumn(
  col: ColumnLike,
  registry: EntityConfig
): FormFieldDef {
  const fromEdit =
    Array.isArray(registry.editFields) &&
    registry.editFields.find((f) => f.name === col.field);
  if (fromEdit) return fromEdit;
  const fromCreate =
    Array.isArray(registry.createFields) &&
    registry.createFields.find((f) => f.name === col.field);
  if (fromCreate) return fromCreate;
  let formType: FormFieldDef["type"] = "text";
  if (col.type === "number") formType = "number";
  return {
    name: col.field,
    label: col.headerName || col.field,
    type: formType,
  };
}
