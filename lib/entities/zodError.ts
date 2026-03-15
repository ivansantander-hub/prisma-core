/**
 * Extrae el primer mensaje de un error de Zod (compatible v3 y v4).
 */
export function getZodFirstMessage(error: unknown): string {
  const err = error as {
    flatten?: () => { fieldErrors: Record<string, string[]> };
    issues?: Array<{ message: string }>;
    message?: string;
  };
  if (err.flatten) {
    const flat = err.flatten();
    const first = Object.values(flat.fieldErrors ?? {}).flat().find(Boolean);
    if (first) return first;
  }
  if (Array.isArray(err.issues) && err.issues[0]?.message) return err.issues[0].message;
  if (typeof err.message === "string") return err.message;
  return "Revisa los campos";
}
