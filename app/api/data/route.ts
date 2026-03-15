import { NextRequest, NextResponse } from "next/server";
import { getMockRows, applySearchFilterSort } from "@/lib/dataGridData";

export type { DemoRow } from "@/lib/dataGridData";

/**
 * API server-side para el DataGrid.
 * Query params: page, pageSize, sort (JSON), filter (JSON), search.
 * Respuesta: { rows, rowCount }
 */

const MOCK_ROWS = getMockRows();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(0, parseInt(searchParams.get("page") ?? "0", 10));
  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(searchParams.get("pageSize") ?? "25", 10))
  );
  const sortParam = searchParams.get("sort");
  const filterParam = searchParams.get("filter");
  const search = (searchParams.get("search") ?? "").trim();

  const rows = applySearchFilterSort(
    MOCK_ROWS,
    search,
    filterParam,
    sortParam
  );
  const rowCount = rows.length;
  const start = page * pageSize;
  const paginatedRows = rows.slice(start, start + pageSize);

  return NextResponse.json({
    rows: paginatedRows,
    rowCount,
  });
}
