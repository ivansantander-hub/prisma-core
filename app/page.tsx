"use client";

import Link from "next/link";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TableChartRoundedIcon from "@mui/icons-material/TableChartRounded";
import { useTheme } from "@mui/material/styles";

const CARD_ACCENTS = [
  "linear-gradient(135deg, #e1bee7 0%, #ce93d8 100%)",
  "linear-gradient(135deg, #80deea 0%, #4dd0e1 100%)",
  "linear-gradient(135deg, #b39ddb 0%, #9575cd 100%)",
  "linear-gradient(135deg, #f48fb1 0%, #ec407a 100%)",
];

export default function HomePage() {
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography
        variant="h4"
        gutterBottom
        component="h2"
        fontWeight={700}
        sx={{ textWrap: "balance" }}
      >
        Dashboard
      </Typography>
      <Typography color="text.secondary" sx={{ mb: { xs: 2, sm: 3 } }}>
        Next.js 16 con App Router. Bienvenido.
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
          gap: 2,
          maxWidth: 720,
        }}
      >
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2,
            ...(isLight && {
              background: "rgba(255, 255, 255, 0.7)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255, 255, 255, 0.6)",
            }),
          }}
        >
          <CardContent
            sx={{
              py: 3,
              px: 3,
              ...(isLight && {
                display: "flex",
                alignItems: "flex-start",
                gap: 2,
              }),
            }}
          >
            {isLight && (
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  background: CARD_ACCENTS[0],
                  flexShrink: 0,
                }}
              />
            )}
            <Box>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                prisma-core-v2
              </Typography>
              <Typography color="text.secondary" variant="body2">
                Proyecto base con MUI X Pro, tema claro/oscuro y Atomic Design.
              </Typography>
            </Box>
          </CardContent>
        </Card>
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2,
            ...(isLight && {
              background: "rgba(255, 255, 255, 0.7)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255, 255, 255, 0.6)",
            }),
          }}
        >
          <CardActionArea component={Link} href="/users">
            <CardContent
              sx={{
                py: 3,
                px: 3,
                display: "flex",
                alignItems: "flex-start",
                gap: 2,
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  background: isLight ? CARD_ACCENTS[1] : "primary.main",
                  color: isLight ? "#00838f" : "primary.contrastText",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <TableChartRoundedIcon />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" fontWeight={600}>
                  Usuarios (admin)
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  CRUD y configuración de columnas desde prisma_core.
                </Typography>
              </Box>
            </CardContent>
          </CardActionArea>
        </Card>
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2,
            ...(isLight && {
              background: "rgba(255, 255, 255, 0.7)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255, 255, 255, 0.6)",
            }),
          }}
        >
          <CardActionArea component={Link} href="/view/users">
            <CardContent
              sx={{
                py: 3,
                px: 3,
                display: "flex",
                alignItems: "flex-start",
                gap: 2,
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  background: isLight ? CARD_ACCENTS[3] : "action.selected",
                  flexShrink: 0,
                }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" fontWeight={600}>
                  Vista solo lectura
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  /view/users: misma grilla sin crear/editar/eliminar (permisos reducidos).
                </Typography>
              </Box>
            </CardContent>
          </CardActionArea>
        </Card>
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2,
            ...(isLight && {
              background: "rgba(255, 255, 255, 0.7)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255, 255, 255, 0.6)",
            }),
          }}
        >
          <CardActionArea component={Link} href="/grid">
            <CardContent
              sx={{
                py: 3,
                px: 3,
                display: "flex",
                alignItems: "flex-start",
                gap: 2,
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  background: isLight ? CARD_ACCENTS[2] : "primary.main",
                  color: isLight ? "#5e35b1" : "primary.contrastText",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <TableChartRoundedIcon />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" fontWeight={600}>
                  DataGrid server-side
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  MUI X Pro: paginación, orden y filtros en servidor.
                </Typography>
              </Box>
            </CardContent>
          </CardActionArea>
        </Card>
      </Box>
    </Box>
  );
}
