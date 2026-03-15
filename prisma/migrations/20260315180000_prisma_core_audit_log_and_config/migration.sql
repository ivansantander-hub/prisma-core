-- Rename AuditLog to prisma_core_audit_log (nucleo del sistema, sin colisionar con tablas de negocio)
ALTER TABLE "AuditLog" RENAME TO "prisma_core_audit_log";

-- Rename indexes to match new table name (opcional; Prisma no exige nombre concreto)
ALTER INDEX "AuditLog_entityType_entityId_idx" RENAME TO "prisma_core_audit_log_entityType_entityId_idx";
ALTER INDEX "AuditLog_userId_idx" RENAME TO "prisma_core_audit_log_userId_idx";
ALTER INDEX "AuditLog_action_idx" RENAME TO "prisma_core_audit_log_action_idx";
ALTER INDEX "AuditLog_createdAt_idx" RENAME TO "prisma_core_audit_log_createdAt_idx";
ALTER INDEX "AuditLog_pkey" RENAME TO "prisma_core_audit_log_pkey";

-- CreateTable: configuración de entidades (registry persistente)
CREATE TABLE "prisma_core_entity_config" (
    "id" TEXT NOT NULL,
    "entityKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "apiUrl" TEXT NOT NULL,
    "exportUrl" TEXT,
    "searchPlaceholder" TEXT,
    "createEnabled" BOOLEAN NOT NULL DEFAULT false,
    "editEnabled" BOOLEAN NOT NULL DEFAULT false,
    "deleteEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createFields" JSONB,
    "editFields" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prisma_core_entity_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable: configuración de columnas por entidad (orden, visible, etc.)
CREATE TABLE "prisma_core_column_config" (
    "id" TEXT NOT NULL,
    "entityKey" TEXT NOT NULL,
    "entityConfigId" TEXT,
    "field" TEXT NOT NULL,
    "headerName" TEXT NOT NULL,
    "width" INTEGER,
    "minWidth" INTEGER,
    "flex" INTEGER,
    "position" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "sortable" BOOLEAN NOT NULL DEFAULT true,
    "filterable" BOOLEAN NOT NULL DEFAULT true,
    "type" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prisma_core_column_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "prisma_core_entity_config_entityKey_key" ON "prisma_core_entity_config"("entityKey");

-- CreateIndex
CREATE INDEX "prisma_core_entity_config_entityKey_idx" ON "prisma_core_entity_config"("entityKey");

-- CreateIndex
CREATE UNIQUE INDEX "prisma_core_column_config_entityKey_field_key" ON "prisma_core_column_config"("entityKey", "field");

-- CreateIndex
CREATE INDEX "prisma_core_column_config_entityKey_idx" ON "prisma_core_column_config"("entityKey");

-- AddForeignKey (opcional: cascade delete columnas si se borra entity config)
ALTER TABLE "prisma_core_column_config" ADD CONSTRAINT "prisma_core_column_config_entityConfigId_fkey" FOREIGN KEY ("entityConfigId") REFERENCES "prisma_core_entity_config"("id") ON DELETE CASCADE ON UPDATE CASCADE;
