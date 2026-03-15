"use client";

import { useParams } from "next/navigation";
import { getEntityConfig } from "@/lib/entities/registry";
import { EntityCrudView } from "@/components/organisms/EntityCrudView";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export default function EntityPage() {
  const params = useParams();
  const entityKey = typeof params.entity === "string" ? params.entity : null;
  const config = entityKey ? getEntityConfig(entityKey) : null;

  if (!entityKey || !config) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="text.secondary">
          Entidad no encontrada. Rutas: users, audit-logs, grid.
        </Typography>
      </Box>
    );
  }

  return <EntityCrudView config={config} />;
}
