"use client";

import React from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import type { EntityConfig } from "@/lib/entities/types";

export interface EntityDeleteModalProps {
  open: boolean;
  row: Record<string, unknown> | null;
  onClose: () => void;
  onSuccess: () => void;
  config: EntityConfig;
}

export function EntityDeleteModal({
  open,
  row,
  onClose,
  onSuccess,
  config,
}: EntityDeleteModalProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleConfirm = async () => {
    if (!row || !("id" in row) || typeof row.id !== "string") return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${config.apiUrl}/${row.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Error al eliminar");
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

  if (!config.deleteEnabled) return null;

  const label = row ? config.getDeleteLabel(row) : "";

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>Eliminar {config.title.toLowerCase()}</DialogTitle>
      <DialogContent>
        <DialogContentText>
          ¿Eliminar {label || "este registro"}? Esta acción no se puede deshacer.
        </DialogContentText>
        {error && (
          <DialogContentText sx={{ color: "error.main", mt: 1 }}>
            {error}
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          color="error"
          variant="contained"
          onClick={handleConfirm}
          disabled={loading || !row}
        >
          {loading ? "Eliminando…" : "Eliminar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
