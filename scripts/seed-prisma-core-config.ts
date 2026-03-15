/**
 * Seed de configuración núcleo: inserta entity + column config por defecto
 * solo si no existen (persistencia: no borra ni sobrescribe config previa del usuario).
 * Uso: pnpm prisma db seed
 */
import "dotenv/config";
import { PrismaClient } from "../generated/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const defaultEntities = [
  {
    entityKey: "users",
    title: "Usuarios",
    apiUrl: "/api/v1/users",
    exportUrl: "/api/v1/users/export",
    searchPlaceholder: "Buscar por email, nombre o rol…",
    createEnabled: true,
    editEnabled: true,
    deleteEnabled: true,
    createFields: [
      { name: "email", label: "Email", type: "email", required: true },
      { name: "name", label: "Nombre", type: "text" },
      { name: "role", label: "Rol", type: "select", required: true, options: { Admin: "Admin", Editor: "Editor", Viewer: "Viewer", Guest: "Guest" } },
    ],
    editFields: [
      { name: "name", label: "Nombre", type: "text" },
      { name: "role", label: "Rol", type: "select", options: { Admin: "Admin", Editor: "Editor", Viewer: "Viewer", Guest: "Guest" } },
    ],
    sortOrder: 0,
    columns: [
      { field: "id", headerName: "ID", width: 120, position: 0 },
      { field: "email", headerName: "Email", flex: 1, minWidth: 200, position: 1 },
      { field: "name", headerName: "Nombre", flex: 1, minWidth: 180, position: 2 },
      { field: "role", headerName: "Rol", width: 120, position: 3 },
      { field: "createdAt", headerName: "Creado", width: 180, type: "dateTime", position: 4 },
    ],
  },
  {
    entityKey: "audit-logs",
    title: "Audit logs",
    apiUrl: "/api/v1/audit-logs",
    exportUrl: "/api/v1/audit-logs/export",
    searchPlaceholder: "Buscar por acción, tipo entidad, ID…",
    createEnabled: false,
    editEnabled: false,
    deleteEnabled: false,
    createFields: [],
    editFields: [],
    sortOrder: 1,
    columns: [
      { field: "id", headerName: "ID", width: 120, position: 0 },
      { field: "action", headerName: "Acción", width: 100, position: 1 },
      { field: "entityType", headerName: "Tipo entidad", width: 120, position: 2 },
      { field: "entityId", headerName: "ID entidad", width: 120, position: 3 },
      { field: "userId", headerName: "ID usuario", width: 120, position: 4 },
      { field: "ip", headerName: "IP", width: 120, position: 5 },
      { field: "createdAt", headerName: "Creado", width: 180, type: "dateTime", position: 6 },
    ],
  },
  {
    entityKey: "grid",
    title: "DataGrid (demo)",
    apiUrl: "/api/data",
    exportUrl: "/api/data/export",
    searchPlaceholder: "Buscar por nombre, email o rol…",
    createEnabled: false,
    editEnabled: false,
    deleteEnabled: false,
    createFields: [],
    editFields: [],
    sortOrder: 2,
    columns: [
      { field: "id", headerName: "ID", width: 120, position: 0 },
      { field: "name", headerName: "Nombre", flex: 1, minWidth: 180, position: 1 },
      { field: "email", headerName: "Email", flex: 1, minWidth: 200, position: 2 },
      { field: "role", headerName: "Rol", width: 120, position: 3 },
      { field: "createdAt", headerName: "Creado", width: 180, type: "dateTime", position: 4 },
    ],
  },
];

async function main() {
  for (const ent of defaultEntities) {
    const existing = await prisma.prismaCoreEntityConfig.findUnique({
      where: { entityKey: ent.entityKey },
    });
    if (existing) {
      console.log("Skip (ya existe):", ent.entityKey);
      continue;
    }
    const { columns, ...entityData } = ent;
    const created = await prisma.prismaCoreEntityConfig.create({
      data: {
        ...entityData,
        createFields: entityData.createFields ?? undefined,
        editFields: entityData.editFields ?? undefined,
      },
    });
    for (const col of columns) {
      await prisma.prismaCoreColumnConfig.create({
        data: {
          entityKey: ent.entityKey,
          entityConfigId: created.id,
          field: col.field,
          headerName: col.headerName,
          width: col.width ?? undefined,
          minWidth: col.minWidth ?? undefined,
          flex: col.flex ?? undefined,
          position: col.position ?? 0,
          type: col.type ?? undefined,
        },
      });
    }
    console.log("Creado:", ent.entityKey);
  }
}

main()
  .then(() => {
    console.log("Seed listo.");
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
