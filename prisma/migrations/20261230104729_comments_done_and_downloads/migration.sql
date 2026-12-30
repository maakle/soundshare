-- AlterTable
ALTER TABLE "comment" ADD COLUMN     "editedAt" TIMESTAMP(3),
ADD COLUMN     "resolvedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "allowDownloads" BOOLEAN NOT NULL DEFAULT false;
