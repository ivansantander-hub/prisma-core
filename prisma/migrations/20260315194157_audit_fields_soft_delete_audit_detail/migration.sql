-- AlterTable (tablas en public; luego 20260315200000 mueve todo a schema prisma_core)
ALTER TABLE "prisma_core_audit_log" ADD COLUMN IF NOT EXISTS "newValues" JSONB,
ADD COLUMN IF NOT EXISTS "oldValues" JSONB;

-- AlterTable
ALTER TABLE "prisma_core_entity_config" ADD COLUMN IF NOT EXISTS "softDeleteEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "softDeleteField" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "updatedById" TEXT;

-- CreateIndex
CREATE INDEX "User_deleted_idx" ON "User"("deleted");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
