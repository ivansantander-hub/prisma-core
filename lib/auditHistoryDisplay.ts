/**
 * Helpers para mostrar historial de auditoría en lenguaje claro (sin JSON crudo).
 * Enfocado en experiencia de usuario: qué se creó, qué se editó y qué cambió.
 */

export type AuditLogEntry = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  userId: string | null;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
};

/** Nombres legibles para campos habituales (se puede extender por entidad). */
const DEFAULT_FIELD_LABELS: Record<string, string> = {
  id: "ID",
  email: "Correo electrónico",
  name: "Nombre",
  role: "Rol",
  createdAt: "Fecha de creación",
  updatedAt: "Fecha de actualización",
  createdById: "Creado por",
  updatedById: "Actualizado por",
  deleted: "Eliminado",
};

function getFieldLabel(field: string, labels?: Record<string, string>): string {
  return labels?.[field] ?? DEFAULT_FIELD_LABELS[field] ?? field;
}

/** Formatea un valor para mostrarlo al usuario (fechas, booleanos, vacíos). */
function formatDisplayValue(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    try {
      return new Date(value).toLocaleString();
    } catch {
      return value;
    }
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Campos que normalmente no mostramos en el resumen (IDs internos, metadata técnica). */
const SKIP_FIELDS = new Set(["id", "createdById", "updatedById"]);

/**
 * Genera un resumen legible para CREATE: "Registro creado con: Campo1 = valor1, Campo2 = valor2."
 */
export function describeCreate(
  newValues: Record<string, unknown> | null,
  fieldLabels?: Record<string, string>
): string {
  if (!newValues || Object.keys(newValues).length === 0) return "Registro creado.";
  const parts: string[] = [];
  for (const [key, val] of Object.entries(newValues)) {
    if (SKIP_FIELDS.has(key)) continue;
    parts.push(`${getFieldLabel(key, fieldLabels)} = ${formatDisplayValue(val)}`);
  }
  return parts.length === 0 ? "Registro creado." : `Registro creado con: ${parts.join("; ")}.`;
}

/**
 * Genera un resumen legible para UPDATE: "Cambios: Campo A: 'antes' → 'después'; Campo B: ..."
 */
export function describeUpdate(
  oldValues: Record<string, unknown> | null,
  newValues: Record<string, unknown> | null,
  fieldLabels?: Record<string, string>
): string {
  if (!oldValues || !newValues) return "Datos actualizados.";
  const changes: string[] = [];
  const allKeys = new Set([...Object.keys(oldValues), ...Object.keys(newValues)]);
  for (const key of allKeys) {
    if (SKIP_FIELDS.has(key)) continue;
    const oldVal = oldValues[key];
    const newVal = newValues[key];
    if (oldVal === newVal) continue;
    const label = getFieldLabel(key, fieldLabels);
    changes.push(`${label}: «${formatDisplayValue(oldVal)}» → «${formatDisplayValue(newVal)}»`);
  }
  return changes.length === 0 ? "Datos actualizados (sin cambios visibles)." : `Cambios: ${changes.join("; ")}.`;
}

/**
 * Genera un resumen para DELETE / SOFT_DELETE: último estado en lenguaje claro.
 */
export function describeDelete(
  oldValues: Record<string, unknown> | null,
  fieldLabels?: Record<string, string>
): string {
  if (!oldValues || Object.keys(oldValues).length === 0) return "Registro eliminado.";
  const parts: string[] = [];
  for (const [key, val] of Object.entries(oldValues)) {
    if (SKIP_FIELDS.has(key)) continue;
    parts.push(`${getFieldLabel(key, fieldLabels)} = ${formatDisplayValue(val)}`);
  }
  return parts.length === 0 ? "Registro eliminado." : `Registro eliminado. Último estado: ${parts.join("; ")}.`;
}

/**
 * Genera un resumen para RESTORE (mismo que create pero con mensaje distinto).
 */
export function describeRestore(
  newValues: Record<string, unknown> | null,
  fieldLabels?: Record<string, string>
): string {
  if (!newValues || Object.keys(newValues).length === 0) return "Registro restaurado.";
  const parts: string[] = [];
  for (const [key, val] of Object.entries(newValues)) {
    if (SKIP_FIELDS.has(key)) continue;
    parts.push(`${getFieldLabel(key, fieldLabels)} = ${formatDisplayValue(val)}`);
  }
  return parts.length === 0 ? "Registro restaurado." : `Registro restaurado. Datos: ${parts.join("; ")}.`;
}

/**
 * Devuelve el texto principal que debe ver el usuario para esta entrada del historial.
 */
export function getAuditSummary(
  entry: AuditLogEntry,
  fieldLabels?: Record<string, string>
): string {
  const action = (entry.action || "").toUpperCase();
  if (action === "CREATE") return describeCreate(entry.newValues, fieldLabels);
  if (action === "UPDATE") return describeUpdate(entry.oldValues, entry.newValues, fieldLabels);
  if (action === "SOFT_DELETE" || action === "DELETE") return describeDelete(entry.oldValues, fieldLabels);
  if (action === "RESTORE") return describeRestore(entry.newValues, fieldLabels);
  if (entry.newValues && Object.keys(entry.newValues).length > 0) {
    return describeCreate(entry.newValues, fieldLabels);
  }
  if (entry.oldValues && Object.keys(entry.oldValues).length > 0) {
    return describeDelete(entry.oldValues, fieldLabels);
  }
  return "Acción registrada.";
}

/** Etiqueta corta de la acción para la UI (badge/timeline). */
export function getActionLabel(action: string): string {
  const a = (action || "").toUpperCase();
  if (a === "CREATE") return "Creado";
  if (a === "UPDATE") return "Editado";
  if (a === "SOFT_DELETE" || a === "DELETE") return "Eliminado";
  if (a === "RESTORE") return "Restaurado";
  return action || "—";
}

/** Estructura para mostrar datos creados/eliminados/restaurados: lista de campo = valor */
export type AuditSummaryField = { label: string; value: string };

/** Estructura para mostrar cambios en una edición: lista de campo con valor anterior y nuevo */
export type AuditSummaryChange = { label: string; from: string; to: string };

export type AuditSummaryStructured =
  | { type: "fields"; items: AuditSummaryField[] }
  | { type: "changes"; items: AuditSummaryChange[] }
  | { type: "empty"; message: string };

/** Orden preferido para mostrar campos (los más importantes primero). */
const FIELD_ORDER = ["name", "email", "role", "deleted", "createdAt", "updatedAt"];

function orderedEntries(obj: Record<string, unknown>, labels?: Record<string, string>): AuditSummaryField[] {
  const keys = Object.keys(obj)
    .filter((key) => !SKIP_FIELDS.has(key))
    .sort((a, b) => {
      const i = FIELD_ORDER.indexOf(a);
      const j = FIELD_ORDER.indexOf(b);
      if (i !== -1 && j !== -1) return i - j;
      if (i !== -1) return -1;
      if (j !== -1) return 1;
      return a.localeCompare(b);
    });
  return keys.map((key) => ({
    label: getFieldLabel(key, labels),
    value: formatDisplayValue(obj[key]),
  }));
}

function orderedFieldKeys(
  oldV: Record<string, unknown>,
  newV: Record<string, unknown>
): string[] {
  const all = new Set([...Object.keys(oldV), ...Object.keys(newV)]);
  return [...all].filter((k) => !SKIP_FIELDS.has(k)).sort((a, b) => {
    const i = FIELD_ORDER.indexOf(a);
    const j = FIELD_ORDER.indexOf(b);
    if (i !== -1 && j !== -1) return i - j;
    if (i !== -1) return -1;
    if (j !== -1) return 1;
    return a.localeCompare(b);
  });
}

/**
 * Devuelve el resumen de la entrada como estructura para renderizar en UI (listas, cambios).
 */
export function getAuditSummaryStructured(
  entry: AuditLogEntry,
  fieldLabels?: Record<string, string>
): AuditSummaryStructured {
  const action = (entry.action || "").toUpperCase();
  if (action === "CREATE" && entry.newValues && Object.keys(entry.newValues).length > 0) {
    const items = orderedEntries(entry.newValues, fieldLabels);
    return items.length ? { type: "fields", items } : { type: "empty", message: "Registro creado." };
  }
  if (action === "RESTORE" && entry.newValues && Object.keys(entry.newValues).length > 0) {
    const items = orderedEntries(entry.newValues, fieldLabels);
    return items.length ? { type: "fields", items } : { type: "empty", message: "Registro restaurado." };
  }
  if ((action === "SOFT_DELETE" || action === "DELETE") && entry.oldValues && Object.keys(entry.oldValues).length > 0) {
    const items = orderedEntries(entry.oldValues, fieldLabels);
    return items.length ? { type: "fields", items } : { type: "empty", message: "Registro eliminado." };
  }
  if (action === "UPDATE" && entry.oldValues && entry.newValues) {
    const keys = orderedFieldKeys(entry.oldValues, entry.newValues);
    const items: AuditSummaryChange[] = [];
    for (const key of keys) {
      const oldVal = entry.oldValues[key];
      const newVal = entry.newValues[key];
      if (oldVal === newVal) continue;
      items.push({
        label: getFieldLabel(key, fieldLabels),
        from: formatDisplayValue(oldVal),
        to: formatDisplayValue(newVal),
      });
    }
    return items.length ? { type: "changes", items } : { type: "empty", message: "Datos actualizados (sin cambios visibles)." };
  }
  if (entry.newValues && Object.keys(entry.newValues).length > 0) {
    const items = orderedEntries(entry.newValues, fieldLabels);
    return items.length ? { type: "fields", items } : { type: "empty", message: "Acción registrada." };
  }
  if (entry.oldValues && Object.keys(entry.oldValues).length > 0) {
    const items = orderedEntries(entry.oldValues, fieldLabels);
    return items.length ? { type: "fields", items } : { type: "empty", message: "Acción registrada." };
  }
  return { type: "empty", message: "Acción registrada." };
}
