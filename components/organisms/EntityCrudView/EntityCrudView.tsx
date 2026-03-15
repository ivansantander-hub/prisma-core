"use client";

import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import type { GridColDef } from "@mui/x-data-grid-pro";
import { ServerDataGrid } from "@/components/organisms/ServerDataGrid";
import { EntityCreateModal } from "@/components/molecules/EntityCreateModal";
import { EntityEditModal } from "@/components/molecules/EntityEditModal";
import { EntityDeleteModal } from "@/components/molecules/EntityDeleteModal";
import type { EntityConfig } from "@/lib/entities/types";

export interface EntityCrudViewProps {
  config: EntityConfig;
}

export function EntityCrudView({ config }: EntityCrudViewProps) {
  const [gridKey, setGridKey] = React.useState(0);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editRow, setEditRow] = React.useState<Record<string, unknown> | null>(null);
  const [deleteRow, setDeleteRow] = React.useState<Record<string, unknown> | null>(null);

  const refreshGrid = React.useCallback(() => setGridKey((k) => k + 1), []);

  const columns: GridColDef[] = React.useMemo(() => {
    const list = [...config.columns];
    if (config.editEnabled || config.deleteEnabled) {
      const actionsCol: GridColDef = {
        field: "actions",
        headerName: "Acciones",
        width: 120,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        renderCell: (params) => (
          <Box sx={{ display: "flex", gap: 0.25 }}>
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
  }, [config.columns, config.editEnabled, config.deleteEnabled]);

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
        {config.createEnabled && (
          <Button
            variant="contained"
            startIcon={<PersonAddOutlinedIcon />}
            onClick={() => setCreateOpen(true)}
          >
            Nuevo
          </Button>
        )}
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
    </Box>
  );
}
