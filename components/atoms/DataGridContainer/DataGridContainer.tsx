"use client";

import Box from "@mui/material/Box";

export interface DataGridContainerProps {
  children: React.ReactNode;
  height?: number | string;
  className?: string;
}

/**
 * Atom: contenedor estándar para el DataGrid (altura y ancho completo).
 */
export function DataGridContainer({
  children,
  height = 500,
  className,
}: DataGridContainerProps) {
  return (
    <Box className={className} sx={{ width: "100%", height }}>
      {children}
    </Box>
  );
}
