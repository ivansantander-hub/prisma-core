"use client";

import React from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import { AuditHistoryTimeline } from "./AuditHistoryTimeline";

export type AuditLogEntry = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  userId: string | null;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
};

export interface AuditHistoryModalProps {
  open: boolean;
  entityType: string;
  entityId: string;
  rowLabel?: string;
  fieldLabels?: Record<string, string>;
  onClose: () => void;
}

export function AuditHistoryModal({
  open,
  entityType,
  entityId,
  rowLabel,
  fieldLabels,
  onClose,
}: AuditHistoryModalProps) {
  const [rows, setRows] = React.useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open || !entityType || !entityId) return;
    setError(null);
    setLoading(true);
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
  }, [open, entityType, entityId]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: 3,
            overflow: "hidden",
            boxShadow: (t) =>
              t.palette.mode === "dark"
                ? "0 24px 48px rgba(0,0,0,0.4)"
                : "0 24px 48px rgba(0,0,0,0.12)",
          },
        },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 700,
          fontSize: "1.25rem",
          borderBottom: 1,
          borderColor: "divider",
          py: 2,
          px: 3,
        }}
      >
        Historial del registro
        {rowLabel ? (
          <Typography component="span" variant="body1" color="text.secondary" fontWeight={500} sx={{ ml: 1 }}>
            {rowLabel}
          </Typography>
        ) : (
          <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
            {entityType}
          </Typography>
        )}
      </DialogTitle>
      <DialogContent sx={{ px: 0, py: 0 }}>
        {loading && (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              py: 8,
              gap: 2,
            }}
          >
            <CircularProgress size={40} thickness={4} />
            <Typography variant="body2" color="text.secondary">
              Cargando historial…
            </Typography>
          </Box>
        )}
        {error && (
          <Box sx={{ px: 3, py: 4 }}>
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          </Box>
        )}
        {!loading && !error && rows.length === 0 && (
          <Box
            sx={{
              px: 3,
              py: 8,
              textAlign: "center",
            }}
          >
            <Typography color="text.secondary" variant="body2">
              No hay historial para este registro.
            </Typography>
          </Box>
        )}
        {!loading && !error && rows.length > 0 && (
          <AuditHistoryTimeline rows={rows} fieldLabels={fieldLabels} />
        )}
      </DialogContent>
      <DialogActions
        sx={{
          borderTop: 1,
          borderColor: "divider",
          px: 3,
          py: 2,
          gap: 1,
        }}
      >
        <Button
          component="a"
          href={`/audit-history/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          size="small"
        >
          Ver en página
        </Button>
        <Box sx={{ flex: 1 }} />
        <Button onClick={onClose} variant="contained">
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
