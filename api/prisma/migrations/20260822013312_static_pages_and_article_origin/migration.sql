-- CreateEnum
CREATE TYPE "ArticleOrigin" AS ENUM ('SUBMISSION', 'TEAM');

-- AlterTable
ALTER TABLE "articles" ADD COLUMN     "originalNewsOrigin" "ArticleOrigin",
ADD COLUMN     "originalNewsSubmittedByAr" TEXT,
ADD COLUMN     "originalNewsSubmittedByEn" TEXT,
ADD COLUMN     "originalNewsSummaryAr" TEXT,
ADD COLUMN     "originalNewsSummaryEn" TEXT,
ADD COLUMN     "originalNewsUrl" TEXT;

-- CreateTable
CREATE TABLE "static_pages" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "layout" TEXT NOT NULL DEFAULT 'document',
    "icon" TEXT NOT NULL DEFAULT 'FileText',
    "eyebrowAr" TEXT NOT NULL DEFAULT '',
    "eyebrowEn" TEXT NOT NULL DEFAULT '',
    "titleAr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "introAr" TEXT NOT NULL DEFAULT '',
    "introEn" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "static_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "static_page_sections" (
    "id" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'FileText',
    "variant" TEXT NOT NULL DEFAULT 'default',
    "titleAr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "bodyAr" TEXT NOT NULL,
    "bodyEn" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "static_page_sections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "static_pages_slug_key" ON "static_pages"("slug");

-- CreateIndex
CREATE INDEX "static_page_sections_pageId_idx" ON "static_page_sections"("pageId");

-- AddForeignKey
ALTER TABLE "static_page_sections" ADD CONSTRAINT "static_page_sections_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "static_pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

