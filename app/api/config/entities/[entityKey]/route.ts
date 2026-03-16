/**
 * GET /api/config/entities/[entityKey] — config completa para la vista (merge DB + registry).
 * PATCH — actualizar entity config (título, flags CRUD, etc.).
 */

import { NextRequest, NextResponse } from "next/server";
import {
  getEntityConfigFromDb,
  mergeEntityConfigWithRegistry,
  ensureEntityConfigFromRegistry,
  type ColumnConfigDto,
} from "@/lib/entities/configFromDb";
import { getEntityKeys } from "@/lib/entities/registry";
import { prisma } from "@/lib/db";

type Params = Promise<{ entityKey: string }>;

export async function GET(
  _request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { entityKey } = await params;
    const keys = getEntityKeys();
    if (!keys.includes(entityKey)) {
      return NextResponse.json(
        { error: "Entidad no encontrada" },
        { status: 404 }
      );
    }
    const dto = await getEntityConfigFromDb(entityKey);
    const merged = mergeEntityConfigWithRegistry(dto, entityKey);
    if (!merged) {
      return NextResponse.json(
        { error: "Entidad no encontrada" },
        { status: 404 }
      );
    }
    const columns: ColumnConfigDto[] =
      dto?.columns ??
      merged.columns.map((c, i) => ({
        field: c.field,
        headerName: (c.headerName as string) ?? c.field,
        width: c.width,
        minWidth: c.minWidth,
        flex: c.flex,
        position: i,
        visible: true,
        editable: true,
        sortable: c.sortable !== false,
        filterable: c.filterable !== false,
        type: c.type as string | undefined,
      }));
    return NextResponse.json({
      entityKey: merged.key,
      title: merged.title,
      apiUrl: merged.apiUrl,
      exportUrl: merged.exportUrl,
      searchPlaceholder: merged.searchPlaceholder,
      createEnabled: merged.createEnabled,
      editEnabled: merged.editEnabled,
      deleteEnabled: merged.deleteEnabled,
      inlineEditEnabled: merged.inlineEditEnabled ?? false,
      softDeleteEnabled: merged.softDeleteEnabled ?? false,
      softDeleteField: merged.softDeleteField ?? null,
      columns,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Error al obtener configuración" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const { entityKey } = await params;
    const body = (await request.json()) as Partial<{
      title: string;
      searchPlaceholder: string;
      createEnabled: boolean;
      editEnabled: boolean;
      deleteEnabled: boolean;
      inlineEditEnabled: boolean;
      softDeleteEnabled: boolean;
      softDeleteField: string | null;
    }>;
    let existing = await prisma.prismaCoreEntityConfig.findUnique({
      where: { entityKey },
    });
    if (!existing) {
      const created = await ensureEntityConfigFromRegistry(entityKey);
      if (!created) {
        return NextResponse.json(
          { error: "Entidad no encontrada en el registry." },
          { status: 404 }
        );
      }
      existing = await prisma.prismaCoreEntityConfig.findUnique({
        where: { entityKey },
      });
    }
    const updated = await prisma.prismaCoreEntityConfig.update({
      where: { entityKey },
      data: {
        ...(body.title != null && { title: body.title }),
        ...(body.searchPlaceholder != null && { searchPlaceholder: body.searchPlaceholder }),
        ...(body.createEnabled != null && { createEnabled: body.createEnabled }),
        ...(body.editEnabled != null && { editEnabled: body.editEnabled }),
        ...(body.deleteEnabled != null && { deleteEnabled: body.deleteEnabled }),
        ...(body.inlineEditEnabled != null && { inlineEditEnabled: body.inlineEditEnabled }),
        ...(body.softDeleteEnabled != null && { softDeleteEnabled: body.softDeleteEnabled }),
        ...(body.softDeleteField !== undefined && { softDeleteField: body.softDeleteField }),
      },
    });
    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Error al actualizar configuración" },
      { status: 500 }
    );
  }
}
