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
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import FormControlLabel from "@mui/material/FormControlLabel";
import type { ColumnConfigDto } from "@/lib/entities/configFromDb";
import { isSystemAuditField } from "@/lib/entities/constants";

export interface EntityConfigModalProps {
  open: boolean;
  entityKey: string;
  title: string;
  createEnabled: boolean;
  editEnabled: boolean;
  deleteEnabled: boolean;
  inlineEditEnabled: boolean;
  softDeleteEnabled: boolean;
  softDeleteField: string;
  columns: ColumnConfigDto[];
  onClose: () => void;
  onSuccess: () => void;
}

export function EntityConfigModal({
  open,
  entityKey,
  title: initialTitle,
  createEnabled: initialCreateEnabled,
  editEnabled: initialEditEnabled,
  deleteEnabled: initialDeleteEnabled,
  inlineEditEnabled: initialInlineEditEnabled,
  softDeleteEnabled: initialSoftDeleteEnabled,
  softDeleteField: initialSoftDeleteField,
  columns: initialColumns,
  onClose,
  onSuccess,
}: EntityConfigModalProps) {
  const [tab, setTab] = React.useState(0);
  const [title, setTitle] = React.useState(initialTitle);
  const [createEnabled, setCreateEnabled] = React.useState(initialCreateEnabled);
  const [editEnabled, setEditEnabled] = React.useState(initialEditEnabled);
  const [deleteEnabled, setDeleteEnabled] = React.useState(initialDeleteEnabled);
  const [inlineEditEnabled, setInlineEditEnabled] = React.useState(initialInlineEditEnabled);
  const [softDeleteEnabled, setSoftDeleteEnabled] = React.useState(initialSoftDeleteEnabled);
  const [softDeleteField, setSoftDeleteField] = React.useState(initialSoftDeleteField || "deleted");
  const [columns, setColumns] = React.useState<ColumnConfigDto[]>(initialColumns);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setTitle(initialTitle);
    setCreateEnabled(initialCreateEnabled);
    setEditEnabled(initialEditEnabled);
    setDeleteEnabled(initialDeleteEnabled);
    setInlineEditEnabled(initialInlineEditEnabled);
    setSoftDeleteEnabled(initialSoftDeleteEnabled);
    setSoftDeleteField(initialSoftDeleteField || "deleted");
    setColumns(initialColumns);
  }, [initialTitle, initialCreateEnabled, initialEditEnabled, initialDeleteEnabled, initialInlineEditEnabled, initialSoftDeleteEnabled, initialSoftDeleteField, initialColumns, open]);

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
      const entityRes = await fetch(`/api/config/entities/${entityKey}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          createEnabled,
          editEnabled,
          deleteEnabled,
          inlineEditEnabled,
          softDeleteEnabled,
          softDeleteField: softDeleteEnabled ? (softDeleteField.trim() || "deleted") : null,
        }),
      });
      const entityData = await entityRes.json();
      if (!entityRes.ok) {
        setError(entityData.error ?? "Error al guardar configuración general");
        return;
      }
      const colsRes = await fetch(`/api/config/entities/${entityKey}/columns`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          columns: columns.map((c, i) => ({
            field: c.field,
            headerName: c.headerName,
            visible: c.visible,
            editable: isSystemAuditField(c.field) ? false : c.editable,
            position: i,
            width: c.width,
            minWidth: c.minWidth,
            flex: c.flex,
            sortable: c.sortable,
            filterable: c.filterable,
          })),
        }),
      });
      const colsData = await colsRes.json();
      if (!colsRes.ok) {
        setError(colsData.error ?? "Error al guardar columnas");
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
      <DialogTitle>Configurar vista: {initialTitle}</DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
          <Tab label="General" id="config-tab-general" aria-controls="config-panel-general" />
          <Tab label="Columnas" id="config-tab-columns" aria-controls="config-panel-columns" />
        </Tabs>

        {tab === 0 && (
          <Box id="config-panel-general" role="tabpanel" aria-labelledby="config-tab-general">
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Opciones generales de la entidad y borrado lógico (soft delete).
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <TextField
                label="Título"
                size="small"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                fullWidth
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={createEnabled}
                    onChange={(e) => setCreateEnabled(e.target.checked)}
                  />
                }
                label="Permitir crear"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={editEnabled}
                    onChange={(e) => setEditEnabled(e.target.checked)}
                  />
                }
                label="Permitir editar"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={deleteEnabled}
                    onChange={(e) => setDeleteEnabled(e.target.checked)}
                  />
                }
                label="Permitir eliminar"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={inlineEditEnabled}
                    onChange={(e) => setInlineEditEnabled(e.target.checked)}
                  />
                }
                label="Edición inline (editar celdas en la grilla)"
              />
              <Box sx={{ mt: 1, pt: 1, borderTop: 1, borderColor: "divider" }}>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Soft delete
                </Typography>
                <FormControlLabel
                  control={
                    <Switch
                      checked={softDeleteEnabled}
                      onChange={(e) => setSoftDeleteEnabled(e.target.checked)}
                    />
                  }
                  label="Usar borrado lógico (eliminar pone el campo a true en lugar de borrar el registro)"
                />
                <TextField
                  label="Campo booleano (ej. deleted)"
                  size="small"
                  value={softDeleteField}
                  onChange={(e) => setSoftDeleteField(e.target.value)}
                  placeholder="deleted"
                  disabled={!softDeleteEnabled}
                  sx={{ mt: 1, display: "block", maxWidth: 280 }}
                  helperText={softDeleteEnabled ? "Debe existir en el modelo del schema." : undefined}
                />
              </Box>
            </Box>
          </Box>
        )}

        {tab === 1 && (
          <Box id="config-panel-columns" role="tabpanel" aria-labelledby="config-tab-columns">
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Columnas visibles en la grilla, editables en el formulario, ordenar y filtrar.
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
                        checked={isSystemAuditField(col.field) ? false : col.editable}
                        disabled={isSystemAuditField(col.field)}
                        onChange={(e) =>
                          !isSystemAuditField(col.field) &&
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
                        inputProps={{ min: 0 }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}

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
