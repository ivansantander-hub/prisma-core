"use client";

import { useParams } from "next/navigation";
import { EntityCrudView } from "@/components/organisms/EntityCrudView";
import { useEntityConfig } from "@/lib/entities/useEntityConfig";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";

export default function EntityPage() {
  const params = useParams();
  const entityKey = typeof params.entity === "string" ? params.entity : null;
  const { config, configColumns, loading, error, refresh } = useEntityConfig(entityKey);

  if (!entityKey) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="text.secondary">
          Entidad no encontrada. Comprueba la URL o el menú.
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
        <Typography color="error">{error ?? "Entidad no encontrada."}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Usa el menú lateral para ir a una entidad.
        </Typography>
      </Box>
    );
  }

  return (
    <EntityCrudView
      config={config}
      configColumns={configColumns}
      entityKey={entityKey}
      onConfigSaved={refresh}
      viewOnly={false}
    />
  );
}
