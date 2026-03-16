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

/** Parámetros que MUI envía a getRows. Puede usar paginationModel O start/end según modo. */
interface GridGetRowsParams {
  paginationModel?: { page: number; pageSize: number };
  /** Paginación por índice (usado en lazy loading o por el core del grid) */
  start?: number;
  end?: number;
  sortModel?: Array<{ field: string; sort: "asc" | "desc" }>;
  filterModel?: {
    items: Array<{ field: string; operator: string; value?: unknown }>;
  };
  quickFilterValues?: string[];
}

export interface ServerDataGridProps<R extends GridValidRowModel = GridValidRowModel> {
  columns: GridColDef<R>[];
  apiUrl: string;
  height?: number | string;
  showToolbar?: boolean;
  searchPlaceholder?: string;
  pageSizeOptions?: number[];
  exportExcelUrl?: string;
  /** Incluir filas soft-deleted en la lista (solo admin). Se envía ?includeDeleted=true al API. */
  includeDeleted?: boolean;
  /** Nombre del campo booleano que indica fila eliminada (ej. "deleted"). Esas filas se muestran sombreadas. */
  deletedRowField?: string;
  /** Al confirmar edición inline, se llama con (newRow, oldRow). Debe devolver la fila actualizada (o rechazar con throw). */
  processRowUpdate?: (newRow: R, oldRow: R) => Promise<R>;
  /** Cuando cambia, se refetch la página actual sin remontar el grid (evita recarga completa). */
  refreshTrigger?: number;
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
  includeDeleted = false,
  deletedRowField,
  processRowUpdate,
  refreshTrigger,
}: ServerDataGridProps<R>) {
  const [quickFilter, setQuickFilter] = React.useState("");
  const apiRef = useGridApiRef();

  const dataSource = React.useMemo(
    () => ({
      getRows: async (
        params: GridGetRowsParams
      ): Promise<ServerGridGetRowsResponse<R>> => {
        let page: number;
        let pageSize: number;
        if (
          typeof params.start === "number" &&
          typeof params.end === "number" &&
          params.end >= params.start
        ) {
          pageSize = params.end - params.start + 1;
          page = Math.floor(params.start / pageSize);
        } else {
          const pm = params.paginationModel ?? { page: 0, pageSize: 25 };
          page = pm.page;
          pageSize = pm.pageSize;
        }
        const sortModel = params.sortModel ?? [];
        const filterModel = params.filterModel ?? { items: [] };
        const searchParams = new URLSearchParams();
        searchParams.set("page", String(page));
        searchParams.set("pageSize", String(pageSize));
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
        if (includeDeleted) {
          searchParams.set("includeDeleted", "true");
        }
        const res = await fetch(`${apiUrl}?${searchParams.toString()}`);
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error((err as { error?: string }).error ?? "Error al cargar datos");
        }
        const data = (await res.json()) as ServerGridGetRowsResponse<R>;
        const rows = Array.isArray(data.rows) ? data.rows : [];
        const rowCount = typeof data.rowCount === "number" ? data.rowCount : rows.length;
        return { rows, rowCount };
      },
    }),
    [apiUrl, quickFilter, includeDeleted]
  );

  // Disparar carga inicial, búsqueda o refresh externo; sin remontar el grid
  React.useEffect(() => {
    const t = setTimeout(() => {
      const api = apiRef.current;
      if (api?.dataSource?.fetchRows) {
        api.dataSource.fetchRows();
      }
    }, 0);
    return () => clearTimeout(t);
  }, [quickFilter, includeDeleted, refreshTrigger]);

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
          lazyLoading
          getRowId={(row) => (row as { id?: string | number }).id ?? String(Math.random())}
          pagination
          pageSizeOptions={pageSizeOptions}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
          }}
          disableRowSelectionOnClick
          autoHeight={false}
          processRowUpdate={processRowUpdate}
          onProcessRowUpdateError={(err) => {
            console.error("[ServerDataGrid] processRowUpdate error:", err);
          }}
          onDataSourceError={(err) => {
            console.error("[ServerDataGrid] dataSource error:", err);
          }}
          getRowClassName={
            deletedRowField
              ? (params) =>
                  (params.row as Record<string, unknown>)[deletedRowField]
                    ? "row-deleted"
                    : ""
              : undefined
          }
          sx={[
            deletedRowField
              ? {
                  "& .row-deleted": {
                    opacity: 0.65,
                    fontStyle: "italic",
                    backgroundColor: "action.hover",
                  },
                }
              : {},
          ]}
        />
      </DataGridContainer>
      </Box>
    </Box>
  );
}
