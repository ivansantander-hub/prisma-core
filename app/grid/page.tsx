"use client";

import { ServerDataGrid } from "@/components/organisms/ServerDataGrid";
import type { GridColDef } from "@mui/x-data-grid-pro";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

const columns: GridColDef[] = [
  { field: "id", headerName: "ID", width: 120 },
  { field: "name", headerName: "Nombre", flex: 1, minWidth: 180 },
  { field: "email", headerName: "Email", flex: 1, minWidth: 200 },
  { field: "role", headerName: "Rol", width: 120 },
  {
    field: "createdAt",
    headerName: "Creado",
    width: 180,
    type: "dateTime",
    valueFormatter: (value) =>
      value ? new Date(value as string).toLocaleString() : "",
  },
];

export default function GridPage() {
  return (
    <Box sx={{ p: { xs: 1.5, sm: 2 }, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <Typography variant="h5" component="h1" sx={{ mb: 2, textWrap: "balance" }}>
        DataGrid server-side (Atomic Design)
      </Typography>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <ServerDataGrid
          columns={columns}
          apiUrl="/api/data"
          height="100%"
          showToolbar
          searchPlaceholder="Buscar por nombre, email o rol…"
          pageSizeOptions={[10, 25, 50, 100]}
        />
      </Box>
    </Box>
  );
}
