"use client";

import React from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Box from "@mui/material/Box";
import type { EntityConfig } from "@/lib/entities/types";
import { getZodFirstMessage } from "@/lib/entities/zodError";

export interface EntityCreateModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  config: EntityConfig;
}

export function EntityCreateModal({
  open,
  onClose,
  onSuccess,
  config,
}: EntityCreateModalProps) {
  const [values, setValues] = React.useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of config.createFields) {
      init[f.name] = f.type === "select" ? (Object.keys(f.options ?? {})[0] ?? "") : "";
    }
    return init;
  });
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload: Record<string, unknown> = {};
    for (const f of config.createFields) {
      const v = values[f.name];
      if (f.type === "number") payload[f.name] = v === "" ? undefined : Number(v);
      else payload[f.name] = v === "" ? undefined : v;
    }
    const parsed = config.createSchema.safeParse(payload);
    if (!parsed.success) {
      setError(getZodFirstMessage(parsed.error));
      return;
    }
    // Si el schema es vacío (p. ej. entidades generadas con emptySchema), Zod devuelve data: {}.
    // En ese caso enviamos el payload construido desde el formulario.
    const body =
      Object.keys(parsed.data as object).length === 0 && Object.keys(payload).length > 0
        ? payload
        : parsed.data;
    setLoading(true);
    try {
      const res = await fetch(config.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al crear");
        return;
      }
      setValues((prev) => {
        const next = { ...prev };
        for (const f of config.createFields) next[f.name] = f.type === "select" ? (Object.keys(f.options ?? {})[0] ?? "") : "";
        return next;
      });
      onSuccess();
      onClose();
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setError(null);
      onClose();
    }
  };

  if (!config.createEnabled || config.createFields.length === 0) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Crear {config.title.toLowerCase()}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            {config.createFields.map((f) =>
              f.type === "select" ? (
                <TextField
                  key={f.name}
                  select
                  label={f.label}
                  value={values[f.name] ?? ""}
                  onChange={(e) => handleChange(f.name, e.target.value)}
                  required={f.required}
                  fullWidth
                  disabled={f.disabled}
                >
                  {Object.entries(f.options ?? {}).map(([value, label]) => (
                    <MenuItem key={value} value={value}>
                      {label}
                    </MenuItem>
                  ))}
                </TextField>
              ) : (
                <TextField
                  key={f.name}
                  label={f.label}
                  type={f.type === "email" ? "email" : f.type === "number" ? "number" : "text"}
                  value={values[f.name] ?? ""}
                  onChange={(e) => handleChange(f.name, e.target.value)}
                  required={f.required}
                  fullWidth
                  disabled={f.disabled}
                />
              )
            )}
            {error && (
              <Box sx={{ color: "error.main", typography: "body2" }}>{error}</Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? "Creando…" : "Crear"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
