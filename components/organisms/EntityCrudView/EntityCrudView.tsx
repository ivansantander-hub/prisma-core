"use client";

import React, { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import RestoreFromTrashOutlinedIcon from "@mui/icons-material/RestoreFromTrashOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import type { GridColDef } from "@mui/x-data-grid-pro";
import { ServerDataGrid } from "@/components/organisms/ServerDataGrid";
import { EntityCreateModal } from "@/components/molecules/EntityCreateModal";
import { EntityEditModal } from "@/components/molecules/EntityEditModal";
import { EntityDeleteModal } from "@/components/molecules/EntityDeleteModal";
import { EntityConfigModal } from "@/components/molecules/EntityConfigModal";
import { AuditHistoryModal } from "@/components/molecules/AuditHistoryModal";
import type { EntityConfig } from "@/lib/entities/types";
import type { ColumnConfigDto } from "@/lib/entities/configFromDb";

export interface EntityCrudViewProps {
  config: EntityConfig;
  /** Si se pasa, se muestra el botón "Configurar vista" y el modal de columnas. */
  configColumns?: ColumnConfigDto[];
  entityKey?: string;
  onConfigSaved?: () => void;
  /** true = vista solo lectura (sin crear/editar/eliminar ni columna acciones). */
  viewOnly?: boolean;
}

export function EntityCrudView({
  config,
  configColumns = [],
  entityKey: entityKeyProp,
  onConfigSaved,
  viewOnly = false,
}: EntityCrudViewProps) {
  const [refreshTrigger, setRefreshTrigger] = React.useState(0);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editRow, setEditRow] = React.useState<Record<string, unknown> | null>(null);
  const [deleteRow, setDeleteRow] = React.useState<Record<string, unknown> | null>(null);
  const [historyRow, setHistoryRow] = React.useState<Record<string, unknown> | null>(null);
  const [configOpen, setConfigOpen] = React.useState(false);
  const [createAuth0LoadingId, setCreateAuth0LoadingId] = useState<string | null>(null);
  const [reactivateLoadingId, setReactivateLoadingId] = useState<string | null>(null);

  /** Refresca solo los datos de la página actual (no remonta el grid). */
  const refreshGrid = React.useCallback(() => setRefreshTrigger((t) => t + 1), []);

  const handleReactivate = React.useCallback(
    async (userId: string) => {
      setReactivateLoadingId(userId);
      try {
        const res = await fetch(`/api/v1/users/${userId}/reactivate`, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          alert(data?.error ?? "Error al reactivar usuario");
          return;
        }
        refreshGrid();
      } finally {
        setReactivateLoadingId(null);
      }
    },
    [refreshGrid]
  );

  const handleCreateAuth0Account = React.useCallback(
    async (userId: string) => {
      setCreateAuth0LoadingId(userId);
      try {
        const res = await fetch(`/api/v1/users/${userId}/create-auth0-account`, {
          method: "POST",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          alert(data?.error ?? "Error al crear cuenta Auth0");
          return;
        }
        refreshGrid();
      } finally {
        setCreateAuth0LoadingId(null);
      }
    },
    [refreshGrid]
  );

  const showActions = !viewOnly && (config.editEnabled || config.deleteEnabled || !!config.entityTypeForAudit);

  const editableFieldSet = React.useMemo(
    () => new Set(config.editFields.map((f) => f.name)),
    [config.editFields]
  );

  const processRowUpdate = React.useCallback(
    async (newRow: Record<string, unknown>, oldRow: Record<string, unknown>) => {
      const id = newRow.id != null ? String(newRow.id) : "";
      if (id === "") throw new Error("Sin id");
      const payload: Record<string, unknown> = {};
      for (const f of config.editFields) {
        const name = f.name;
        if (newRow[name] !== oldRow[name]) payload[name] = newRow[name];
      }
      if (Object.keys(payload).length === 0) return newRow;
      const res = await fetch(`${config.apiUrl}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? "Error al actualizar");
      }
      const updated = (await res.json()) as Record<string, unknown>;
      return updated;
    },
    [config.apiUrl, config.editFields]
  );

  const columns: GridColDef[] = React.useMemo(() => {
    const list = config.columns.map((col) => {
      if (config.inlineEditEnabled && editableFieldSet.has(col.field as string)) {
        return {
          ...col,
          editable: (params: { row: Record<string, unknown> }) =>
            config.isRowInlineEditable?.(params.row) !== false,
        };
      }
      return col;
    });
    if (showActions) {
      const actionsCol: GridColDef = {
        field: "actions",
        headerName: "Acciones",
        width: 156,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        renderCell: (params) => {
          const row = params.row as Record<string, unknown>;
          const rowId =
            params.id !== undefined && params.id !== null
              ? String(params.id)
              : "";
          const hasAuth0 = row.auth0Id != null && row.auth0Id !== "";
          const isDeleted = row.deleted === true;
          const showCreateAuth0 =
            config.key === "users" &&
            !hasAuth0 &&
            !isDeleted;
          const showReactivate = config.key === "users" && isDeleted;
          const isCreateAuth0Loading = createAuth0LoadingId === rowId;
          const isReactivateLoading = reactivateLoadingId === rowId;
          return (
            <Box sx={{ display: "flex", gap: 0.25 }}>
              {config.entityTypeForAudit && (
                <IconButton
                  size="small"
                  onClick={() => setHistoryRow(row)}
                  aria-label="Historial"
                  title="Ver historial de auditoría"
                >
                  <HistoryOutlinedIcon fontSize="small" />
                </IconButton>
              )}
              {showReactivate && (
                <Tooltip title="Reactivar usuario y desbloquear en Auth0">
                  <span>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleReactivate(rowId)}
                      disabled={isReactivateLoading}
                      aria-label="Reactivar"
                    >
                      <RestoreFromTrashOutlinedIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              )}
              {showCreateAuth0 && (
                <Tooltip title="Crear cuenta Auth0 para este usuario">
                  <span>
                    <IconButton
                      size="small"
                      onClick={() => handleCreateAuth0Account(rowId)}
                      disabled={isCreateAuth0Loading}
                      aria-label="Crear cuenta Auth0"
                    >
                      <VpnKeyOutlinedIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              )}
              {config.editEnabled && !isDeleted && (
                <IconButton
                  size="small"
                  onClick={() => setEditRow(row)}
                  aria-label="Editar"
                >
                  <EditOutlinedIcon fontSize="small" />
                </IconButton>
              )}
              {config.deleteEnabled && !isDeleted && (
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => setDeleteRow(row)}
                  aria-label="Eliminar"
                >
                  <DeleteOutlinedIcon fontSize="small" />
                </IconButton>
              )}
            </Box>
          );
        },
      };
      list.unshift(actionsCol);
    }
    return list;
  }, [
    config.columns,
    config.key,
    config.entityTypeForAudit,
    config.editEnabled,
    config.deleteEnabled,
    config.inlineEditEnabled,
    config.isRowInlineEditable,
    editableFieldSet,
    showActions,
    createAuth0LoadingId,
    handleCreateAuth0Account,
    reactivateLoadingId,
    handleReactivate,
  ]);

  const canShowConfig = !viewOnly && configColumns.length > 0 && entityKeyProp;
  const entityKey = entityKeyProp ?? config.key;

  return (
    <Box
      sx={{
        p: { xs: 1.5, sm: 2 },
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
          mb: 2,
        }}
      >
        <Typography variant="h5" component="h1" sx={{ textWrap: "balance" }}>
          {config.title}
        </Typography>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          {canShowConfig && (
            <Button
              variant="outlined"
              startIcon={<SettingsOutlinedIcon />}
              onClick={() => setConfigOpen(true)}
            >
              Configurar vista
            </Button>
          )}
          {!viewOnly && config.createEnabled && (
            <Button
              variant="contained"
              startIcon={<PersonAddOutlinedIcon />}
              onClick={() => setCreateOpen(true)}
            >
              Nuevo
            </Button>
          )}
        </Box>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <ServerDataGrid
          columns={columns}
          apiUrl={config.apiUrl}
          height="100%"
          showToolbar
          searchPlaceholder={config.searchPlaceholder ?? "Buscar…"}
          pageSizeOptions={[10, 25, 50, 100]}
          exportExcelUrl={config.exportUrl}
          includeDeleted={!viewOnly && !!config.softDeleteField}
          deletedRowField={config.softDeleteField}
          refreshTrigger={refreshTrigger}
          processRowUpdate={
            !viewOnly && config.inlineEditEnabled && config.editEnabled
              ? (processRowUpdate as (newRow: Record<string, unknown>, oldRow: Record<string, unknown>) => Promise<Record<string, unknown>>)
              : undefined
          }
        />
      </Box>

      <EntityCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={refreshGrid}
        config={config}
      />
      <EntityEditModal
        open={editRow != null}
        row={editRow}
        onClose={() => setEditRow(null)}
        onSuccess={refreshGrid}
        config={config}
      />
      <EntityDeleteModal
        open={deleteRow != null}
        row={deleteRow}
        onClose={() => setDeleteRow(null)}
        onSuccess={refreshGrid}
        config={config}
      />
      {config.entityTypeForAudit && (
        <AuditHistoryModal
          open={historyRow !== null}
          entityType={config.entityTypeForAudit}
          entityId={
            historyRow !== null &&
            historyRow.id != null &&
            (typeof historyRow.id === "string" || typeof historyRow.id === "number")
              ? String(historyRow.id)
              : ""
          }
          rowLabel={historyRow ? config.getDeleteLabel(historyRow) : undefined}
          fieldLabels={Object.fromEntries(
            config.columns
              .filter((c) => "field" in c && c.field)
              .map((c) => [c.field as string, (c.headerName as string) ?? (c.field as string)])
          )}
          onClose={() => setHistoryRow(null)}
        />
      )}
      {canShowConfig && (
        <EntityConfigModal
          open={configOpen}
          entityKey={entityKey}
          title={config.title}
          createEnabled={config.createEnabled}
          editEnabled={config.editEnabled}
          deleteEnabled={config.deleteEnabled}
          inlineEditEnabled={config.inlineEditEnabled ?? false}
          softDeleteEnabled={config.softDeleteEnabled ?? false}
          softDeleteField={config.softDeleteField ?? ""}
          columns={configColumns}
          onClose={() => setConfigOpen(false)}
          onSuccess={() => {
            refreshGrid();
            onConfigSaved?.();
          }}
        />
      )}
    </Box>
  );
}
