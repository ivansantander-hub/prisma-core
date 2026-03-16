/**
 * Schemas Zod por entidad.
 * Validación unificada para crear/editar; reutilizable en API y en formularios genéricos.
 */

import { z } from "zod";

const ROLES = ["Admin", "Editor", "Viewer", "Guest"] as const;

export const userCreateSchema = z.object({
  email: z.string().min(1, "Email requerido").email("Email no válido"),
  name: z.string().optional().nullable(),
  role: z.enum(ROLES).default("Viewer"),
});

export const userUpdateSchema = z.object({
  email: z.string().min(1, "Email requerido").email("Email no válido").optional(),
  name: z.string().optional().nullable(),
  role: z.enum(ROLES).optional(),
});

export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;

/** Demo / grid de ejemplo: mismo formato que el mock actual */
export const demoRowCreateSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  email: z.string().min(1, "Email requerido").email("Email no válido"),
  role: z.enum(ROLES).default("Viewer"),
});

export const demoRowUpdateSchema = z.object({
  name: z.string().optional(),
  email: z.string().email().optional(),
  role: z.enum(ROLES).optional(),
});

export type DemoRowCreateInput = z.infer<typeof demoRowCreateSchema>;
export type DemoRowUpdateInput = z.infer<typeof demoRowUpdateSchema>;
