-- CreateEnum
CREATE TYPE "FeaturedPickStatus" AS ENUM ('PENDING', 'PUBLISHED', 'RETRACTED');

-- AlterTable
ALTER TABLE "Cycle" ADD COLUMN "featuredProjectId" TEXT,
ADD COLUMN "featuredReason" TEXT,
ADD COLUMN "featuredScores" JSONB,
ADD COLUMN "featuredScore" DOUBLE PRECISION,
ADD COLUMN "featuredStatus" "FeaturedPickStatus",
ADD COLUMN "featuredAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Project" ADD COLUMN "aiSummary" TEXT,
ADD COLUMN "aiSummaryAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Cycle_featuredProjectId_key" ON "Cycle"("featuredProjectId");

-- AddForeignKey
ALTER TABLE "Cycle" ADD CONSTRAINT "Cycle_featuredProjectId_fkey" FOREIGN KEY ("featuredProjectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;
