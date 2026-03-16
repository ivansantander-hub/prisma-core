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
import Collapse from "@mui/material/Collapse";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import RestoreIcon from "@mui/icons-material/Restore";
import CodeIcon from "@mui/icons-material/Code";
import { getActionLabel, getAuditSummaryStructured } from "@/lib/auditHistoryDisplay";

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

function formatDate(s: string): string {
  try {
    return new Date(s).toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return s;
  }
}

function formatRelative(s: string): string {
  try {
    const d = new Date(s);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffM = Math.floor(diffMs / 60000);
    const diffH = Math.floor(diffMs / 3600000);
    const diffD = Math.floor(diffMs / 86400000);
    if (diffM < 1) return "Ahora";
    if (diffM < 60) return `Hace ${diffM} min`;
    if (diffH < 24) return `Hace ${diffH} h`;
    if (diffD < 7) return `Hace ${diffD} días`;
    return formatDate(s);
  } catch {
    return s;
  }
}

function getActionIcon(action: string) {
  const a = (action || "").toUpperCase();
  if (a === "CREATE") return AddCircleOutlineIcon;
  if (a === "UPDATE") return EditOutlinedIcon;
  if (a === "RESTORE") return RestoreIcon;
  if (a === "SOFT_DELETE" || a === "DELETE") return DeleteOutlineIcon;
  return EditOutlinedIcon;
}

function getActionColor(action: string): "success" | "primary" | "info" | "error" | "default" {
  const a = (action || "").toUpperCase();
  if (a === "CREATE") return "success";
  if (a === "UPDATE") return "primary";
  if (a === "RESTORE") return "info";
  if (a === "SOFT_DELETE" || a === "DELETE") return "error";
  return "default";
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
  const [expandedDetailId, setExpandedDetailId] = React.useState<string | null>(null);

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
          <Box
            sx={{
              position: "relative",
              py: 3,
              px: 3,
            }}
          >
            {/* Línea vertical del timeline (centrada en el círculo 40px: 20 - 1) */}
            <Box
              sx={{
                position: "absolute",
                left: 19,
                top: 40,
                bottom: 40,
                width: 2,
                bgcolor: "divider",
                borderRadius: 1,
              }}
            />
            <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
              {rows.map((row, index) => {
                const summaryStruct = getAuditSummaryStructured(row, fieldLabels);
                const actionLabel = getActionLabel(row.action);
                const Icon = getActionIcon(row.action);
                const color = getActionColor(row.action);
                const hasDetail =
                  (row.oldValues != null && Object.keys(row.oldValues).length > 0) ||
                  (row.newValues != null && Object.keys(row.newValues).length > 0);
                return (
                  <Box
                    component="li"
                    key={row.id}
                    sx={{
                      position: "relative",
                      pl: 6,
                      pb: 3,
                      "&:last-of-type": { pb: 0 },
                      animation: "auditFadeIn 0.35s ease-out both",
                      animationDelay: `${index * 0.06}s`,
                      "@keyframes auditFadeIn": {
                        from: { opacity: 0, transform: "translateY(8px)" },
                        to: { opacity: 1, transform: "translateY(0)" },
                      },
                    }}
                  >
                    {/* Nodo del timeline */}
                    <Box
                      sx={{
                        position: "absolute",
                        left: 0,
                        top: 8,
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: `${color}.main`,
                        color: `${color}.contrastText`,
                        boxShadow: (t) =>
                          t.palette.mode === "dark"
                            ? `0 0 0 3px ${t.palette.background.paper}`
                            : `0 2px 8px ${color === "default" ? (t.palette.grey as unknown as { main: string }).main : (t.palette as unknown as Record<string, { main: string }>)[color]?.main ?? (t.palette.grey as unknown as { main: string }).main}40`,
                        zIndex: 1,
                      }}
                    >
                      <Icon sx={{ fontSize: 20 }} />
                    </Box>
                    {/* Tarjeta del evento */}
                    <Box
                      sx={{
                        borderRadius: 2,
                        border: 1,
                        borderColor: "divider",
                        bgcolor: "background.paper",
                        overflow: "hidden",
                        transition: "border-color 0.2s, box-shadow 0.2s",
                        "&:hover": {
                          borderColor: "divider",
                          boxShadow: (t) =>
                            t.palette.mode === "dark"
                              ? "0 4px 20px rgba(0,0,0,0.3)"
                              : "0 4px 20px rgba(0,0,0,0.06)",
                        },
                      }}
                    >
                      <Box sx={{ px: 2, py: 1.5 }}>
                        <Box
                          sx={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 1.5,
                            mb: 1,
                          }}
                        >
                          <Typography
                            variant="overline"
                            sx={{
                              fontWeight: 700,
                              letterSpacing: 0.8,
                              color: `${color}.main`,
                            }}
                          >
                            {actionLabel}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(row.createdAt)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.85 }}>
                            · {formatRelative(row.createdAt)}
                          </Typography>
                          {row.userId && (
                            <Typography variant="caption" color="text.secondary">
                              · Usuario {row.userId}
                            </Typography>
                          )}
                        </Box>
                        {summaryStruct.type === "empty" && (
                          <Typography variant="body2" color="text.secondary">
                            {summaryStruct.message}
                          </Typography>
                        )}
                        {summaryStruct.type === "fields" && (
                          <Box
                            component="dl"
                            sx={{
                              m: 0,
                              display: "grid",
                              gridTemplateColumns: "auto 1fr",
                              gap: "4px 16px",
                              alignItems: "baseline",
                              "& dt": { fontWeight: 600, color: "text.secondary", fontSize: "0.8125rem" },
                              "& dd": { m: 0, fontSize: "0.875rem", color: "text.primary" },
                            }}
                          >
                            {summaryStruct.items.map((item) => (
                              <React.Fragment key={item.label}>
                                <Box component="dt">{item.label}</Box>
                                <Box component="dd">{item.value}</Box>
                              </React.Fragment>
                            ))}
                          </Box>
                        )}
                        {summaryStruct.type === "changes" && (
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
                            {summaryStruct.items.map((item) => (
                              <Box
                                key={item.label}
                                sx={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  alignItems: "baseline",
                                  gap: 0.75,
                                  fontSize: "0.875rem",
                                }}
                              >
                                <Typography
                                  component="span"
                                  variant="body2"
                                  fontWeight={600}
                                  color="text.secondary"
                                >
                                  {item.label}
                                </Typography>
                                <Typography
                                  component="span"
                                  variant="body2"
                                  sx={{
                                    color: "text.secondary",
                                    textDecoration: "line-through",
                                  }}
                                >
                                  {item.from}
                                </Typography>
                                <Typography component="span" variant="body2" color="text.secondary">
                                  →
                                </Typography>
                                <Typography component="span" variant="body2" fontWeight={500}>
                                  {item.to}
                                </Typography>
                              </Box>
                            ))}
                          </Box>
                        )}
                        {hasDetail && (
                          <>
                            <Button
                              size="small"
                              startIcon={<CodeIcon sx={{ fontSize: 16 }} />}
                              onClick={() =>
                                setExpandedDetailId((prev) => (prev === row.id ? null : row.id))
                              }
                              sx={{
                                mt: 1.5,
                                textTransform: "none",
                                fontSize: "0.75rem",
                              }}
                            >
                              {expandedDetailId === row.id ? "Ocultar JSON" : "Ver JSON"}
                            </Button>
                            <Collapse in={expandedDetailId === row.id}>
                              <Box
                                sx={{
                                  mt: 1,
                                  p: 1.5,
                                  borderRadius: 1,
                                  bgcolor: "action.hover",
                                  fontSize: "0.7rem",
                                  fontFamily: "monospace",
                                  overflow: "auto",
                                  maxHeight: 200,
                                }}
                              >
                                {row.oldValues != null && Object.keys(row.oldValues).length > 0 && (
                                  <Box sx={{ mb: 1 }}>
                                    <Typography variant="caption" color="text.secondary">
                                      Estado anterior
                                    </Typography>
                                    <Box component="pre" sx={{ m: 0, whiteSpace: "pre-wrap" }}>
                                      {JSON.stringify(row.oldValues, null, 2)}
                                    </Box>
                                  </Box>
                                )}
                                {row.newValues != null && Object.keys(row.newValues).length > 0 && (
                                  <Box>
                                    <Typography variant="caption" color="text.secondary">
                                      Estado nuevo
                                    </Typography>
                                    <Box component="pre" sx={{ m: 0, whiteSpace: "pre-wrap" }}>
                                      {JSON.stringify(row.newValues, null, 2)}
                                    </Box>
                                  </Box>
                                )}
                              </Box>
                            </Collapse>
                          </>
                        )}
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions
        sx={{
          borderTop: 1,
          borderColor: "divider",
          px: 3,
          py: 2,
        }}
      >
        <Button onClick={onClose} variant="contained">
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
