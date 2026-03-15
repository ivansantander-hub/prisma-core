"use client";

import React from "react";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Box from "@mui/material/Box";
import { useToneStore } from "@/stores/useToneStore";
import type { Tone } from "@/quarks/theme";

const TONES: { value: Tone; label: string; color: string }[] = [
  { value: "purple", label: "Morado", color: "#6E4DA2" },
  { value: "blue", label: "Azul", color: "#1976d2" },
  { value: "green", label: "Verde", color: "#2e7d32" },
];

/**
 * Selector de tono (morado / azul / verde). Persiste en Zustand.
 */
export function ToneSelector() {
  const { tone, setTone } = useToneStore();

  return (
    <ToggleButtonGroup
      value={tone}
      exclusive
      onChange={(_, newTone: Tone | null) => {
        if (newTone) setTone(newTone);
      }}
      aria-label="Seleccionar combinación de colores"
      size="small"
      sx={{
        "& .MuiToggleButtonGroup-grouped": {
          border: 1,
          "&.Mui-selected": { fontWeight: 600 },
        },
      }}
    >
      {TONES.map(({ value, label, color }) => (
        <ToggleButton
          key={value}
          value={value}
          aria-label={label}
          aria-pressed={tone === value}
          sx={{
            gap: { xs: 0.25, sm: 0.5 },
            px: { xs: 0.75, sm: 1 },
            "&.Mui-selected": {
              "& .MuiTouchRipple-root": { color },
            },
          }}
        >
          <Box
            component="span"
            sx={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: color,
              display: "inline-block",
              flexShrink: 0,
            }}
            aria-hidden
          />
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            {label}
          </Box>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
