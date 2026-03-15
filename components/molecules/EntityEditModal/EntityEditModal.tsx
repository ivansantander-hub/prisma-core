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

export interface EntityEditModalProps {
  open: boolean;
  row: Record<string, unknown> | null;
  onClose: () => void;
  onSuccess: () => void;
  config: EntityConfig;
}

export function EntityEditModal({
  open,
  row,
  onClose,
  onSuccess,
  config,
}: EntityEditModalProps) {
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (row && config.editFields.length > 0) {
      const next: Record<string, string> = {};
      for (const f of config.editFields) {
        const v = row[f.name];
        next[f.name] = v != null ? String(v) : "";
      }
      setValues(next);
    }
  }, [row, config.editFields]);

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!row || !("id" in row) || typeof row.id !== "string") return;
    setError(null);
    const payload: Record<string, unknown> = {};
    for (const f of config.editFields) {
      const v = values[f.name];
      if (f.type === "number") payload[f.name] = v === "" ? undefined : Number(v);
      else payload[f.name] = v === "" ? undefined : v;
    }
    const parsed = config.updateSchema.safeParse(payload);
    if (!parsed.success) {
      setError(getZodFirstMessage(parsed.error));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${config.apiUrl}/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al actualizar");
        return;
      }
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

  if (!config.editEnabled || config.editFields.length === 0) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Editar {config.title.toLowerCase()}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            {config.editFields.map((f) =>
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
          <Button type="submit" variant="contained" disabled={loading || !row}>
            {loading ? "Guardando…" : "Guardar"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
