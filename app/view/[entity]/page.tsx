"use client";

/**
 * Vista de solo lectura para una entidad: /view/users, /view/audit-logs, etc.
 * Usa la misma configuración que el admin (columnas visibles/orden desde prisma_core).
 * Sin botones crear/editar/eliminar; para usuarios con permisos reducidos (auth pendiente).
 */

import { useParams } from "next/navigation";
import { EntityCrudView } from "@/components/organisms/EntityCrudView";
import { useEntityConfig } from "@/lib/entities/useEntityConfig";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";

export default function ViewEntityPage() {
  const params = useParams();
  const entityKey = typeof params.entity === "string" ? params.entity : null;
  const { config, configColumns, loading, error } = useEntityConfig(entityKey);

  if (!entityKey) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="text.secondary">
          Vista no encontrada. Rutas: /view/users, /view/audit-logs, /view/grid.
        </Typography>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 200 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !config) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="error">{error ?? "Vista no encontrada."}</Typography>
      </Box>
    );
  }

  return (
    <EntityCrudView
      config={config}
      configColumns={[]}
      entityKey={entityKey}
      viewOnly={true}
    />
  );
}
