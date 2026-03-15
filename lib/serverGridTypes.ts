/**
 * Tipos para el DataGrid server-side.
 * Compatibles con los params que envía MUI Data Grid (paginación, orden, filtro).
 */

export interface ServerGridPaginationModel {
  page: number;
  pageSize: number;
}

export interface ServerGridSortItem {
  field: string;
  sort: "asc" | "desc";
}

export interface ServerGridFilterItem {
  field: string;
  operator: string;
  value?: unknown;
}

export interface ServerGridFilterModel {
  items: ServerGridFilterItem[];
}

export interface ServerGridGetRowsParams {
  paginationModel: ServerGridPaginationModel;
  sortModel: ServerGridSortItem[];
  filterModel: ServerGridFilterModel;
  /** Para búsqueda global (quick filter) si la API lo soporta */
  quickFilterValues?: string[];
}

export interface ServerGridGetRowsResponse<R = Record<string, unknown>> {
  rows: R[];
  rowCount: number;
}
