-- CreateTable
CREATE TABLE "news_ticker_items" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "link" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_ticker_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "news_ticker_items_link_key" ON "news_ticker_items"("link");

-- CreateIndex
CREATE INDEX "news_ticker_items_publishedAt_idx" ON "news_ticker_items"("publishedAt");
