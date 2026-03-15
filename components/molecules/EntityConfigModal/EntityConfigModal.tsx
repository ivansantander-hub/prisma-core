"use client";

import React from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ColumnConfigDto } from "@/lib/entities/configFromDb";

export interface EntityConfigModalProps {
  open: boolean;
  entityKey: string;
  title: string;
  columns: ColumnConfigDto[];
  onClose: () => void;
  onSuccess: () => void;
}

export function EntityConfigModal({
  open,
  entityKey,
  title,
  columns: initialColumns,
  onClose,
  onSuccess,
}: EntityConfigModalProps) {
  const [columns, setColumns] = React.useState<ColumnConfigDto[]>(initialColumns);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setColumns(initialColumns);
  }, [initialColumns, open]);

  const handleColumnChange = (field: string, patch: Partial<ColumnConfigDto>) => {
    setColumns((prev) =>
      prev.map((c) => (c.field === field ? { ...c, ...patch } : c))
    );
  };

  const handleMove = (field: string, delta: number) => {
    const idx = columns.findIndex((c) => c.field === field);
    if (idx < 0) return;
    const newIdx = Math.max(0, Math.min(columns.length - 1, idx + delta));
    if (newIdx === idx) return;
    const next = [...columns];
    const [removed] = next.splice(idx, 1);
    next.splice(newIdx, 0, { ...removed, position: newIdx });
    setColumns(
      next.map((c, i) => ({ ...c, position: i }))
    );
  };

  const handleSave = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/config/entities/${entityKey}/columns`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          columns: columns.map((c, i) => ({
            field: c.field,
            headerName: c.headerName,
            visible: c.visible,
            editable: c.editable,
            position: i,
            width: c.width,
            minWidth: c.minWidth,
            flex: c.flex,
            sortable: c.sortable,
            filterable: c.filterable,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al guardar");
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

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>Configurar vista: {title}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Define qué columnas se muestran en la grilla, cuáles son editables y su orden.
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Campo</TableCell>
              <TableCell>Encabezado</TableCell>
              <TableCell align="center">Visible</TableCell>
              <TableCell align="center">Editable</TableCell>
              <TableCell align="center">Ordenar</TableCell>
              <TableCell align="center">Filtrar</TableCell>
              <TableCell align="center">Orden</TableCell>
              <TableCell>Ancho</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {columns.map((col) => (
              <TableRow key={col.field}>
                <TableCell>{col.field}</TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    value={col.headerName}
                    onChange={(e) =>
                      handleColumnChange(col.field, { headerName: e.target.value })
                    }
                    fullWidth
                    margin="none"
                  />
                </TableCell>
                <TableCell align="center">
                  <Switch
                    checked={col.visible}
                    onChange={(e) =>
                      handleColumnChange(col.field, { visible: e.target.checked })
                    }
                    size="small"
                  />
                </TableCell>
                <TableCell align="center">
                  <Switch
                    checked={col.editable}
                    onChange={(e) =>
                      handleColumnChange(col.field, { editable: e.target.checked })
                    }
                    size="small"
                  />
                </TableCell>
                <TableCell align="center">
                  <Switch
                    checked={col.sortable ?? true}
                    onChange={(e) =>
                      handleColumnChange(col.field, { sortable: e.target.checked })
                    }
                    size="small"
                  />
                </TableCell>
                <TableCell align="center">
                  <Switch
                    checked={col.filterable ?? true}
                    onChange={(e) =>
                      handleColumnChange(col.field, { filterable: e.target.checked })
                    }
                    size="small"
                  />
                </TableCell>
                <TableCell align="center">
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.5 }}>
                    <Button
                      size="small"
                      onClick={() => handleMove(col.field, -1)}
                      disabled={columns.findIndex((c) => c.field === col.field) === 0}
                    >
                      ↑
                    </Button>
                    <Button
                      size="small"
                      onClick={() => handleMove(col.field, 1)}
                      disabled={
                        columns.findIndex((c) => c.field === col.field) ===
                        columns.length - 1
                      }
                    >
                      ↓
                    </Button>
                  </Box>
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    value={col.width ?? ""}
                    onChange={(e) =>
                      handleColumnChange(col.field, {
                        width: e.target.value === "" ? undefined : Number(e.target.value),
                      })
                    }
                    placeholder="Ancho"
                    sx={{ width: 80 }}
                    slotProps={{ input: { min: 0 } }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {error && (
          <Box sx={{ color: "error.main", typography: "body2", mt: 2 }}>
            {error}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancelar
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={loading}>
          {loading ? "Guardando…" : "Guardar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
