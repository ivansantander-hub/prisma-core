/**
 * GET /api/config/entities
 * Lista entityKeys con título (para navegación o selector).
 */

import { NextResponse } from "next/server";
import { listEntityConfigKeys, getEntityConfigFromDb } from "@/lib/entities/configFromDb";
import { getEntityConfig } from "@/lib/entities/registry";

export async function GET() {
  try {
    const keys = await listEntityConfigKeys();
    const items = await Promise.all(
      keys.map(async (entityKey) => {
        const fromDb = await getEntityConfigFromDb(entityKey);
        const fromRegistry = getEntityConfig(entityKey);
        return {
          entityKey,
          title: fromDb?.title ?? fromRegistry?.title ?? entityKey,
          hasConfig: !!fromDb,
        };
      })
    );
    return NextResponse.json(items);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Error al listar configuración" },
      { status: 500 }
    );
  }
}
