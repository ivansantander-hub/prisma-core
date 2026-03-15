"use client";

import React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import SearchIcon from "@mui/icons-material/Search";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

export interface DataGridToolbarProps {
  /** Placeholder del campo de búsqueda */
  searchPlaceholder?: string;
  /** Valor controlado de búsqueda */
  searchValue?: string;
  /** Callback cuando cambia la búsqueda (para enviar al servidor) */
  onSearchChange?: (value: string) => void;
  /** Debounce en ms (0 = sin debounce) */
  debounceMs?: number;
  /** URL base para exportar Excel (GET con mismos query: search, sort, filter). Si no se pasa, no se muestra el botón. */
  exportExcelUrl?: string;
  /** Params para export (search, sort, filter). Si se pasa getExportParams, se usa al hacer clic para leer estado actual del grid. */
  exportParams?: { search?: string; sort?: string; filter?: string };
  /** Si se pasa, se invoca al hacer clic en Exportar para obtener params actuales (p. ej. sort/filter del grid). */
  getExportParams?: () => { search?: string; sort?: string; filter?: string };
}

/**
 * Molecule: barra de herramientas del DataGrid con búsqueda.
 * La búsqueda se delega al padre para que el servidor aplique el filtro.
 */
export function DataGridToolbar({
  searchPlaceholder = "Buscar…",
  searchValue = "",
  onSearchChange,
  debounceMs = 300,
  exportExcelUrl,
  exportParams = {},
  getExportParams,
}: DataGridToolbarProps) {
  const [localValue, setLocalValue] = React.useState(searchValue);
  const [exporting, setExporting] = React.useState(false);

  React.useEffect(() => {
    setLocalValue(searchValue);
  }, [searchValue]);

  const debouncedOnChange = React.useMemo(() => {
    if (!onSearchChange || debounceMs <= 0)
      return (v: string) => onSearchChange?.(v);
    let t: ReturnType<typeof setTimeout>;
    return (v: string) => {
      clearTimeout(t);
      t = setTimeout(() => onSearchChange(v), debounceMs);
    };
  }, [onSearchChange, debounceMs]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setLocalValue(v);
    debouncedOnChange(v);
  };

  const handleExportExcel = React.useCallback(async () => {
    if (!exportExcelUrl) return;
    setExporting(true);
    try {
      const resolved = getExportParams ? getExportParams() : exportParams;
      const params = new URLSearchParams();
      if (resolved.search?.trim()) params.set("search", resolved.search.trim());
      if (resolved.sort) params.set("sort", resolved.sort);
      if (resolved.filter) params.set("filter", resolved.filter);
      const url = `${exportExcelUrl}?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Error al exportar");
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="?([^";]+)"?/);
      const filename = match?.[1] ?? `exportacion-${new Date().toISOString().slice(0, 10)}.xlsx`;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      // Error al exportar (opcional: mostrar snackbar)
    } finally {
      setExporting(false);
    }
  }, [exportExcelUrl, exportParams, getExportParams]);

  return (
    <Box sx={{ p: 1.5, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
      <TextField
        size="small"
        name="grid-search"
        autoComplete="off"
        placeholder={searchPlaceholder}
        value={localValue}
        onChange={handleChange}
        aria-label="Buscar en la tabla"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" aria-hidden />
            </InputAdornment>
          ),
        }}
        sx={{ minWidth: 280 }}
      />
      {exportExcelUrl && (
        <Button
          size="small"
          variant="outlined"
          startIcon={<FileDownloadOutlinedIcon />}
          onClick={handleExportExcel}
          disabled={exporting}
          aria-label="Exportar tabla a Excel"
        >
          {exporting ? "Exportando…" : "Exportar Excel"}
        </Button>
      )}
    </Box>
  );
}
