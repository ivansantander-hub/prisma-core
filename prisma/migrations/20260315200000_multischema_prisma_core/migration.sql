-- CreateSchema: nucleo del sistema en schema separado
CREATE SCHEMA IF NOT EXISTS "prisma_core";

-- CreateTable: audit_log en prisma_core (incl. oldValues/newValues si ya existen en public)
CREATE TABLE "prisma_core"."audit_log" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "userId" TEXT,
    "oldValues" JSONB,
    "newValues" JSONB,
    "metadata" JSONB,
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- Migrar datos desde public (prisma_core_audit_log puede tener oldValues/newValues por 15194157)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'prisma_core_audit_log') THEN
    INSERT INTO prisma_core.audit_log (id, action, "entityType", "entityId", "userId", "oldValues", "newValues", metadata, ip, "userAgent", "createdAt")
    SELECT id, action, "entityType", "entityId", "userId", "oldValues", "newValues", metadata, ip, "userAgent", "createdAt"
    FROM public.prisma_core_audit_log;
    DROP TABLE public.prisma_core_audit_log;
  ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'AuditLog') THEN
    INSERT INTO prisma_core.audit_log (id, action, "entityType", "entityId", "userId", metadata, ip, "userAgent", "createdAt")
    SELECT id, action, "entityType", "entityId", "userId", metadata, ip, "userAgent", "createdAt" FROM public."AuditLog";
    DROP TABLE public."AuditLog";
  END IF;
END $$;

CREATE INDEX "audit_log_entityType_entityId_idx" ON "prisma_core"."audit_log"("entityType", "entityId");
CREATE INDEX "audit_log_userId_idx" ON "prisma_core"."audit_log"("userId");
CREATE INDEX "audit_log_action_idx" ON "prisma_core"."audit_log"("action");
CREATE INDEX "audit_log_createdAt_idx" ON "prisma_core"."audit_log"("createdAt");

-- CreateTable: entity_config en prisma_core (incl. softDelete si ya existen en public)
CREATE TABLE "prisma_core"."entity_config" (
    "id" TEXT NOT NULL,
    "entityKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "apiUrl" TEXT NOT NULL,
    "exportUrl" TEXT,
    "searchPlaceholder" TEXT,
    "createEnabled" BOOLEAN NOT NULL DEFAULT false,
    "editEnabled" BOOLEAN NOT NULL DEFAULT false,
    "deleteEnabled" BOOLEAN NOT NULL DEFAULT false,
    "softDeleteEnabled" BOOLEAN NOT NULL DEFAULT false,
    "softDeleteField" TEXT,
    "createFields" JSONB,
    "editFields" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "entity_config_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "entity_config_entityKey_key" ON "prisma_core"."entity_config"("entityKey");
CREATE INDEX "entity_config_entityKey_idx" ON "prisma_core"."entity_config"("entityKey");

-- CreateTable: column_config en prisma_core
CREATE TABLE "prisma_core"."column_config" (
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

    CONSTRAINT "column_config_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "column_config_entityKey_field_key" ON "prisma_core"."column_config"("entityKey", "field");
CREATE INDEX "column_config_entityKey_idx" ON "prisma_core"."column_config"("entityKey");

-- Migrar entity_config y column_config desde public (entity_config puede tener softDelete*)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'prisma_core_entity_config') THEN
    INSERT INTO prisma_core.entity_config (id, "entityKey", title, "apiUrl", "exportUrl", "searchPlaceholder", "createEnabled", "editEnabled", "deleteEnabled", "softDeleteEnabled", "softDeleteField", "createFields", "editFields", "sortOrder", "createdAt", "updatedAt")
    SELECT id, "entityKey", title, "apiUrl", "exportUrl", "searchPlaceholder", "createEnabled", "editEnabled", "deleteEnabled", COALESCE("softDeleteEnabled", false), "softDeleteField", "createFields", "editFields", "sortOrder", "createdAt", "updatedAt"
    FROM public.prisma_core_entity_config;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'prisma_core_column_config') THEN
    INSERT INTO prisma_core.column_config SELECT * FROM public.prisma_core_column_config;
  END IF;
  DROP TABLE IF EXISTS public.prisma_core_column_config;
  DROP TABLE IF EXISTS public.prisma_core_entity_config;
END $$;

-- AddForeignKey
ALTER TABLE "prisma_core"."column_config" ADD CONSTRAINT "column_config_entityConfigId_fkey" FOREIGN KEY ("entityConfigId") REFERENCES "prisma_core"."entity_config"("id") ON DELETE CASCADE ON UPDATE CASCADE;
