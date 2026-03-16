"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { AuditHistoryTimeline } from "@/components/molecules/AuditHistoryModal/AuditHistoryTimeline";
import type { AuditLogEntry } from "@/components/molecules/AuditHistoryModal";

export function AuditHistoryPageClient({
  entityType,
  entityId,
}: {
  entityType: string;
  entityId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = React.useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!entityType || !entityId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      entityType,
      entityId,
      pageSize: "100",
      page: "0",
    });
    fetch(`/api/v1/audit-logs?${params}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          setRows([]);
        } else {
          const list = data.rows ?? [];
          setRows([...list].reverse());
        }
      })
      .catch(() => {
        setError("Error al cargar el historial");
        setRows([]);
      })
      .finally(() => setLoading(false));
  }, [entityType, entityId]);

  return (
    <Box
      sx={{
        p: { xs: 1.5, sm: 2 },
        maxWidth: 720,
        mx: "auto",
        minHeight: "100%",
      }}
    >
      <Box sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button startIcon={<ArrowBackIcon />} size="small" onClick={() => router.back()} sx={{ mr: 1 }}>
          Volver
        </Button>
      </Box>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
        Historial de auditoría
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {entityType} · {entityId}
      </Typography>

      {loading && (
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", py: 8, gap: 2 }}>
          <CircularProgress size={40} thickness={4} />
          <Typography variant="body2" color="text.secondary">
            Cargando historial…
          </Typography>
        </Box>
      )}
      {error && (
        <Box sx={{ py: 4 }}>
          <Typography color="error" variant="body2">
            {error}
          </Typography>
        </Box>
      )}
      {!loading && !error && rows.length === 0 && (
        <Box sx={{ py: 8, textAlign: "center" }}>
          <Typography color="text.secondary" variant="body2">
            No hay historial para este registro.
          </Typography>
        </Box>
      )}
      {!loading && !error && rows.length > 0 && (
        <AuditHistoryTimeline rows={rows} />
      )}
    </Box>
  );
}
