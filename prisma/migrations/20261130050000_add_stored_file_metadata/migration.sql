-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('PAYMENT_RECEIPT', 'PROFILE_PHOTO', 'IDENTITY_DOCUMENT', 'MEMBERSHIP_CARD', 'MEDIA', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "FileStatus" AS ENUM ('ACTIVE', 'REPLACED', 'DELETED');

-- CreateTable
CREATE TABLE "StoredFile" (
    "id" TEXT NOT NULL,
    "memberId" TEXT,
    "fileType" "FileType" NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileKey" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploadedById" TEXT,
    "status" "FileStatus" NOT NULL DEFAULT 'ACTIVE',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "StoredFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_fileKey_key" ON "StoredFile"("fileKey");

-- CreateIndex
CREATE INDEX "StoredFile_memberId_fileType_status_idx" ON "StoredFile"("memberId", "fileType", "status");

-- CreateIndex
CREATE INDEX "StoredFile_fileType_status_idx" ON "StoredFile"("fileType", "status");

-- AddForeignKey
ALTER TABLE "StoredFile" ADD CONSTRAINT "StoredFile_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

