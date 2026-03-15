"use client";

import React from "react";
import {
  DataGridPro,
  type GridColDef,
  type GridValidRowModel,
  useGridApiRef,
} from "@mui/x-data-grid-pro";
import Box from "@mui/material/Box";
import { DataGridContainer } from "@/components/atoms/DataGridContainer";
import { DataGridToolbar } from "@/components/molecules/DataGridToolbar";
import type { ServerGridGetRowsResponse } from "@/lib/serverGridTypes";

/** Parámetros que MUI envía a getRows (paginationModel puede ser undefined) */
interface GridGetRowsParams {
  paginationModel?: { page: number; pageSize: number };
  sortModel?: Array<{ field: string; sort: "asc" | "desc" }>;
  filterModel?: {
    items: Array<{ field: string; operator: string; value?: unknown }>;
  };
  quickFilterValues?: string[];
}

export interface ServerDataGridProps<R extends GridValidRowModel = GridValidRowModel> {
  /** Definición de columnas */
  columns: GridColDef<R>[];
  /** URL base del API que devuelve { rows, rowCount }. Se llama con query params. */
  apiUrl: string;
  /** Altura del contenedor */
  height?: number | string;
  /** Mostrar barra de búsqueda (quick filter) que se envía al servidor */
  showToolbar?: boolean;
  /** Placeholder del campo de búsqueda */
  searchPlaceholder?: string;
  /** Tamaños de página permitidos */
  pageSizeOptions?: number[];
  /** URL para exportar Excel (GET, mismos params search/sort/filter). Por defecto apiUrl + '/export'. */
  exportExcelUrl?: string;
}

/**
 * Organism: DataGrid Pro con datos 100% server-side.
 * Paginación, orden y filtros (incluida búsqueda) se envían al servidor.
 */
export function ServerDataGrid<R extends GridValidRowModel = GridValidRowModel>({
  columns,
  apiUrl,
  height = 500,
  showToolbar = true,
  searchPlaceholder = "Buscar…",
  pageSizeOptions = [10, 25, 50, 100],
  exportExcelUrl = `${apiUrl.replace(/\/$/, "")}/export`,
}: ServerDataGridProps<R>) {
  const [quickFilter, setQuickFilter] = React.useState("");
  const apiRef = useGridApiRef();

  const dataSource = React.useMemo(
    () => ({
      getRows: async (
        params: GridGetRowsParams
      ): Promise<ServerGridGetRowsResponse<R>> => {
        const paginationModel = params.paginationModel ?? { page: 0, pageSize: 25 };
        const sortModel = params.sortModel ?? [];
        const filterModel = params.filterModel ?? { items: [] };
        const searchParams = new URLSearchParams();
        searchParams.set("page", String(paginationModel.page));
        searchParams.set("pageSize", String(paginationModel.pageSize));
        if (sortModel.length > 0) {
          searchParams.set(
            "sort",
            JSON.stringify(sortModel.map((s) => ({ field: s.field, sort: s.sort })))
          );
        }
        if (filterModel.items.length > 0) {
          searchParams.set("filter", JSON.stringify(filterModel.items));
        }
        if (quickFilter.trim()) {
          searchParams.set("search", quickFilter.trim());
        }
        const res = await fetch(`${apiUrl}?${searchParams.toString()}`);
        if (!res.ok) throw new Error("Error al cargar datos");
        const data = (await res.json()) as ServerGridGetRowsResponse<R>;
        return { rows: data.rows, rowCount: data.rowCount };
      },
    }),
    [apiUrl, quickFilter]
  );

  React.useEffect(() => {
    const api = apiRef.current;
    if (api?.dataSource?.fetchRows) {
      api.dataSource.fetchRows();
    }
  }, [quickFilter, apiRef]);

  const getExportParams = React.useCallback(() => {
    const api = apiRef.current as unknown as {
      state?: {
        sort?: { sortModel?: Array<{ field: string; sort: string }> };
        filter?: { filterModel?: { items?: unknown[] } };
      };
    } | null;
    let sortStr: string | undefined;
    let filterStr: string | undefined;
    try {
      const sortModel = api?.state?.sort?.sortModel;
      if (Array.isArray(sortModel) && sortModel.length > 0) {
        sortStr = JSON.stringify(sortModel.map((s) => ({ field: s.field, sort: s.sort })));
      }
      const filterItems = api?.state?.filter?.filterModel?.items;
      if (Array.isArray(filterItems) && filterItems.length > 0) {
        filterStr = JSON.stringify(filterItems);
      }
    } catch {
      // ignore
    }
    return { search: quickFilter, sort: sortStr, filter: filterStr };
  }, [quickFilter]);

  const toolbarComponent = showToolbar ? (
    <DataGridToolbar
      searchPlaceholder={searchPlaceholder}
      searchValue={quickFilter}
      onSearchChange={setQuickFilter}
      debounceMs={300}
      exportExcelUrl={exportExcelUrl}
      exportParams={{ search: quickFilter }}
      getExportParams={getExportParams}
    />
  ) : null;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {toolbarComponent != null && (
        <Box sx={{ flexShrink: 0 }}>{toolbarComponent}</Box>
      )}
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <DataGridContainer height="100%">
        <DataGridPro
          apiRef={apiRef}
          columns={columns}
          dataSource={dataSource as any}
          pagination
          pageSizeOptions={pageSizeOptions}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
          }}
          disableRowSelectionOnClick
          autoHeight={false}
        />
      </DataGridContainer>
      </Box>
    </Box>
  );
}
