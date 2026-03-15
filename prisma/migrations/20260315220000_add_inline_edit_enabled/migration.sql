-- AlterTable (tabla real: entity_config por @@map)
ALTER TABLE "prisma_core"."entity_config" ADD COLUMN "inlineEditEnabled" BOOLEAN NOT NULL DEFAULT false;
