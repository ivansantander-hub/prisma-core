/**
 * PATCH /api/config/entities/[entityKey]/columns
 * Actualiza la configuración de columnas (visible, editable, position, width, sortable, filterable, etc.).
 * Si la entidad no existe en DB, se crea desde el registry y luego se aplican las columnas.
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureEntityConfigFromRegistry } from "@/lib/entities/configFromDb";

type Params = Promise<{ entityKey: string }>;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { entityKey } = await params;
    const body = (await request.json()) as {
      columns: Array<{
        field: string;
        headerName?: string;
        visible?: boolean;
        editable?: boolean;
        position?: number;
        width?: number;
        minWidth?: number;
        flex?: number;
        sortable?: boolean;
        filterable?: boolean;
      }>;
    };
    if (!Array.isArray(body.columns)) {
      return NextResponse.json(
        { error: "Se requiere 'columns' como array" },
        { status: 400 }
      );
    }
    let entity = await prisma.prismaCoreEntityConfig.findUnique({
      where: { entityKey },
      select: { id: true },
    });
    if (!entity) {
      const created = await ensureEntityConfigFromRegistry(entityKey);
      if (!created) {
        return NextResponse.json(
          { error: "Entidad no encontrada en el registry." },
          { status: 404 }
        );
      }
      entity = created;
    }
    for (let i = 0; i < body.columns.length; i++) {
      const col = body.columns[i];
      if (!col.field) continue;
      await prisma.prismaCoreColumnConfig.upsert({
        where: {
          entityKey_field: { entityKey, field: col.field },
        },
        create: {
          entityKey,
          entityConfigId: entity.id,
          field: col.field,
          headerName: col.headerName ?? col.field,
          position: col.position ?? i,
          visible: col.visible ?? true,
          editable: col.editable ?? true,
          sortable: col.sortable ?? true,
          filterable: col.filterable ?? true,
          width: col.width ?? null,
          minWidth: col.minWidth ?? null,
          flex: col.flex ?? null,
        },
        update: {
          ...(col.headerName != null && { headerName: col.headerName }),
          ...(col.visible != null && { visible: col.visible }),
          ...(col.editable != null && { editable: col.editable }),
          ...(col.position != null && { position: col.position }),
          ...(col.width != null && { width: col.width }),
          ...(col.minWidth != null && { minWidth: col.minWidth }),
          ...(col.flex != null && { flex: col.flex }),
          ...(col.sortable != null && { sortable: col.sortable }),
          ...(col.filterable != null && { filterable: col.filterable }),
        },
      });
    }
    const updated = await prisma.prismaCoreColumnConfig.findMany({
      where: { entityKey },
      orderBy: { position: "asc" },
    });
    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Error al actualizar columnas" },
      { status: 500 }
    );
  }
}
