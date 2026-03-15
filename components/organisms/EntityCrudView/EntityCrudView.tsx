"use client";

import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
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
  const [gridKey, setGridKey] = React.useState(0);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editRow, setEditRow] = React.useState<Record<string, unknown> | null>(null);
  const [deleteRow, setDeleteRow] = React.useState<Record<string, unknown> | null>(null);
  const [historyRow, setHistoryRow] = React.useState<Record<string, unknown> | null>(null);
  const [configOpen, setConfigOpen] = React.useState(false);

  const refreshGrid = React.useCallback(() => setGridKey((k) => k + 1), []);

  const showActions = !viewOnly && (config.editEnabled || config.deleteEnabled || !!config.entityTypeForAudit);

  const columns: GridColDef[] = React.useMemo(() => {
    const list = [...config.columns];
    if (showActions) {
      const actionsCol: GridColDef = {
        field: "actions",
        headerName: "Acciones",
        width: 156,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        renderCell: (params) => (
          <Box sx={{ display: "flex", gap: 0.25 }}>
            {config.entityTypeForAudit && (
              <IconButton
                size="small"
                onClick={() => setHistoryRow(params.row as Record<string, unknown>)}
                aria-label="Historial"
                title="Ver historial de auditoría"
              >
                <HistoryOutlinedIcon fontSize="small" />
              </IconButton>
            )}
            {config.editEnabled && (
              <IconButton
                size="small"
                onClick={() => setEditRow(params.row as Record<string, unknown>)}
                aria-label="Editar"
              >
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            )}
            {config.deleteEnabled && (
              <IconButton
                size="small"
                color="error"
                onClick={() => setDeleteRow(params.row as Record<string, unknown>)}
                aria-label="Eliminar"
              >
                <DeleteOutlinedIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
        ),
      };
      list.unshift(actionsCol);
    }
    return list;
  }, [config.columns, showActions]);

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
          key={gridKey}
          columns={columns}
          apiUrl={config.apiUrl}
          height="100%"
          showToolbar
          searchPlaceholder={config.searchPlaceholder ?? "Buscar…"}
          pageSizeOptions={[10, 25, 50, 100]}
          exportExcelUrl={config.exportUrl}
          includeDeleted={!viewOnly && !!config.softDeleteField}
          deletedRowField={config.softDeleteField}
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
          open={historyRow != null}
          entityType={config.entityTypeForAudit}
          entityId={historyRow?.id != null ? String(historyRow.id) : ""}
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
