-- AlterTable: añadir editable a column_config (gestión desde modal de config)
ALTER TABLE "prisma_core"."column_config" ADD COLUMN IF NOT EXISTS "editable" BOOLEAN NOT NULL DEFAULT true;
