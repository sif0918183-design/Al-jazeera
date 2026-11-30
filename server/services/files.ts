import type { FileType, Prisma } from '@prisma/client';

export type StoredFileInput = {
  memberId?: string | null;
  fileType: FileType;
  fileName: string;
  fileKey: string;
  fileSize: number;
  mimeType: string;
  uploadedById?: string | null;
};

/** Records the metadata of an object that already lives in the private bucket. */
export async function recordStoredFile(tx: Prisma.TransactionClient, input: StoredFileInput) {
  return tx.storedFile.create({
    data: {
      memberId: input.memberId ?? null,
      fileType: input.fileType,
      fileName: input.fileName.slice(0, 180),
      fileKey: input.fileKey,
      fileSize: input.fileSize,
      mimeType: input.mimeType,
      uploadedById: input.uploadedById ?? input.memberId ?? null,
      status: 'ACTIVE',
    },
  });
}

/** Marks earlier uploads of the same kind as replaced once a newer one is stored. */
export async function retirePreviousFiles(
  tx: Prisma.TransactionClient,
  where: { memberId: string; fileType: FileType },
) {
  await tx.storedFile.updateMany({
    where: { memberId: where.memberId, fileType: where.fileType, status: 'ACTIVE' },
    data: { status: 'REPLACED' },
  });
}

export async function markFileReviewed(
  tx: Prisma.TransactionClient,
  where: { memberId: string; fileType: FileType },
  reviewerId: string,
) {
  await tx.storedFile.updateMany({
    where: { memberId: where.memberId, fileType: where.fileType, status: 'ACTIVE' },
    data: { reviewedById: reviewerId, reviewedAt: new Date() },
  });
}
