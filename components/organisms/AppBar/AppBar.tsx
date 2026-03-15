"use client";

import React from "react";
import MuiAppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { ThemeModeToggle } from "@/components/molecules/ThemeModeToggle";

/**
 * Organism: barra superior con título/logo y toggle de tema.
 * Composición: MUI AppBar (atoms) + Toolbar + Typography + Link + ThemeModeToggle (molecule).
 */
export function AppBar() {
  return (
    <MuiAppBar position="sticky" elevation={0} sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
      <Toolbar variant="dense" sx={{ justifyContent: "space-between" }}>
        <Typography
          component={Link}
          href="/"
          variant="h6"
          sx={{
            fontWeight: 600,
            textDecoration: "none",
            color: "inherit",
          }}
        >
          prisma-core-v2
        </Typography>
        <ThemeModeToggle />
      </Toolbar>
    </MuiAppBar>
  );
}
