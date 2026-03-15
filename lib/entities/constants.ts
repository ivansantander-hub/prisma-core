/**
 * Nombres de campos que no deben ser editables en formularios (auditoría / sistema).
 * No se muestran en el modal de edición aunque la columna esté marcada editable en la config.
 */
export const DEFAULT_NON_EDITABLE_FIELDS = [
  "id",
  "createdAt",
  "updatedAt",
  "createdById",
  "updatedById",
  "deleted",
  "deletedAt",
] as const;

const nonEditableSet = new Set<string>(DEFAULT_NON_EDITABLE_FIELDS);

export function isSystemAuditField(fieldName: string): boolean {
  return nonEditableSet.has(fieldName);
}
