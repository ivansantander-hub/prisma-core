import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getMockRows, applySearchFilterSort } from "@/lib/dataGridData";

const MAX_EXPORT_ROWS = 10_000;

/**
 * GET /api/data/export
 * Mismos query params que /api/data: search, sort, filter.
 * Devuelve Excel (server-side) con los datos filtrados/ordenados.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sortParam = searchParams.get("sort");
  const filterParam = searchParams.get("filter");
  const search = (searchParams.get("search") ?? "").trim();

  const rows = applySearchFilterSort(
    getMockRows(),
    search,
    filterParam,
    sortParam
  );
  const limited = rows.slice(0, MAX_EXPORT_ROWS);

  const sheetData = limited.map((r) => ({
    ID: r.id,
    Nombre: r.name,
    Email: r.email,
    Rol: r.role,
    Creado: r.createdAt,
  }));

  const ws = XLSX.utils.json_to_sheet(sheetData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Datos");

  const buffer = XLSX.write(wb, {
    type: "buffer",
    bookType: "xlsx",
    bookSST: false,
  }) as Buffer;

  const filename = `exportacion-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
