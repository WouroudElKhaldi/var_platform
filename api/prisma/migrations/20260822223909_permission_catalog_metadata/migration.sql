-- CreateEnum
CREATE TYPE "PermissionKind" AS ENUM ('AREA', 'ACTION');

-- AlterTable
ALTER TABLE "permissions" ADD COLUMN     "area" TEXT,
ADD COLUMN     "group" TEXT,
ADD COLUMN     "kind" "PermissionKind" NOT NULL DEFAULT 'ACTION',
ADD COLUMN     "level" TEXT,
ADD COLUMN     "sensitive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "permissions_kind_idx" ON "permissions"("kind");

