"use client";

import React, { useMemo, useLayoutEffect } from "react";
import {
  ThemeProvider,
  createTheme,
  type PaletteMode,
} from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { LicenseInfo } from "@mui/x-license";
import { ColorModeProvider, useColorMode } from "./ColorModeContext";
import { DashboardLayout } from "@/components/organisms/DashboardLayout";
import { useToneStore } from "@/stores/useToneStore";
import { TONE_PALETTES, type Tone } from "@/quarks/theme";

function getTheme(mode: PaletteMode, tone: Tone) {
  const palette = TONE_PALETTES[tone];
  const isDark = mode === "dark";
  const primaryMain = isDark ? palette.primaryDark : palette.primaryLight;
  const primaryLight = isDark ? palette.primaryLightDark : palette.primaryLight;

  return createTheme({
    palette: {
      mode,
      primary: {
        main: primaryMain,
        light: primaryLight,
        dark: isDark ? "#7c3aed" : palette.primaryLight,
      },
      secondary: {
        main: isDark ? palette.primaryLightDark : palette.primaryLight,
      },
      background: {
        default: isDark ? palette.dataGridBgDark : "rgba(255, 255, 255, 0.45)",
        paper: isDark ? palette.dataGridHeaderBgDark : "rgba(255, 255, 255, 0.82)",
      },
      divider: isDark
        ? "rgba(255, 255, 255, 0.08)"
        : "rgba(0, 0, 0, 0.06)",
    },
    shape: { borderRadius: 10 },
    transitions: {
      duration: { shortest: 200, shorter: 250, short: 300, standard: 350 },
    },
    typography: {
      fontFamily:
        '"Plus Jakarta Sans", "DM Sans", "Segoe UI", system-ui, sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
    },
    // MuiDataGrid es de @mui/x-data-grid-pro; el tipo de Theme no lo incluye
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            transition: "background-color 0.35s ease-out, border-color 0.35s ease-out, box-shadow 0.35s ease-out",
            ...(mode === "light" && {
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
              border: "1px solid rgba(255, 255, 255, 0.65)",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.06)",
            }),
            ...(mode === "dark" && {
              border: "1px solid rgba(255, 255, 255, 0.06)",
              boxShadow: "0 4px 24px rgba(0, 0, 0, 0.2)",
            }),
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundImage: "none",
            borderRight: "none",
            transition: "background 0.35s ease-out, background-color 0.35s ease-out, border-color 0.35s ease-out",
            ...(mode === "light" && {
              background: palette.sidebarGradientLight,
              boxShadow: "4px 0 24px rgba(0, 0, 0, 0.12)",
            }),
            ...(mode === "dark" && {
              backgroundColor: palette.sidebarBgDark,
              borderRight: "1px solid rgba(255, 255, 255, 0.06)",
            }),
          },
        },
      },
      MuiDataGrid: {
        styleOverrides: {
          root: {
            transition: "background-color 0.35s ease-out",
            "& .MuiDataGrid-scrollShadow": { display: "none" },
            ...(isDark && {
              backgroundColor: palette.dataGridBgDark,
              "& .MuiDataGrid-main": { backgroundColor: palette.dataGridBgDark },
              "& .MuiDataGrid-row, & .MuiDataGrid-cell": {
                borderBottomColor: "rgba(255, 255, 255, 0.06)",
              },
            }),
            "& .MuiDataGrid-columnHeaders": {
              position: "sticky",
              top: 0,
              zIndex: 1,
              backgroundColor: isDark ? palette.dataGridHeaderBgDark : "rgba(255, 255, 255, 0.82)",
              transition: "background-color 0.35s ease-out",
            },
            "& .MuiDataGrid-virtualScroller": { marginTop: "0 !important" },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            "&:focus-visible": {
              outline: "2px solid currentColor",
              outlineOffset: 2,
            },
            ...(mode === "light" && {
              color: "rgba(255, 255, 255, 0.85)",
              "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.1)" },
              "&.Mui-selected": {
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                color: "#fff",
                borderLeft: "none",
              },
            }),
            ...(mode === "dark" && {
              "&.Mui-selected": {
                backgroundColor: palette.selectedBgDark,
                borderLeft: `3px solid ${palette.primaryDark}`,
              },
            }),
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            "&:focus-visible": {
              outline: "2px solid currentColor",
              outlineOffset: 2,
            },
          },
        },
      },
    } as any,
  });
}

function ThemeInner({ children }: Readonly<{ children: React.ReactNode }>) {
  const { resolvedMode } = useColorMode();
  const tone = useToneStore((s) => s.tone);
  const theme = useMemo(
    () => getTheme(resolvedMode as PaletteMode, tone),
    [resolvedMode, tone]
  );
  useLayoutEffect(() => {
    document.documentElement.dataset.tone = tone;
  }, [tone]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <DashboardLayout>{children}</DashboardLayout>
    </ThemeProvider>
  );
}

function MuiXLicense() {
  useLayoutEffect(() => {
    const key = process.env.NEXT_PUBLIC_MUI_X_LICENSE_KEY;
    if (key) {
      LicenseInfo.setLicenseKey(key);
    }
  }, []);
  return null;
}

export function AppTheme({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ColorModeProvider>
      <MuiXLicense />
      <ThemeInner>{children}</ThemeInner>
    </ColorModeProvider>
  );
}
