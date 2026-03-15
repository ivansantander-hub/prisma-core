"use client";

import React from "react";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import { useColorMode } from "@/components/theme/ColorModeContext";

/**
 * Molecule: botón para alternar entre tema claro y oscuro.
 * Usa el contexto de color mode (theme) y un atom (IconButton) + Tooltip.
 */
export function ThemeModeToggle() {
  const { resolvedMode, toggleMode } = useColorMode();
  const isDark = resolvedMode === "dark";

  return (
    <Tooltip title={isDark ? "Usar tema claro" : "Usar tema oscuro"}>
      <IconButton
        onClick={toggleMode}
        color="inherit"
        aria-label={isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      >
        {isDark ? (
          <LightModeOutlinedIcon fontSize="small" />
        ) : (
          <DarkModeOutlinedIcon fontSize="small" />
        )}
      </IconButton>
    </Tooltip>
  );
}
