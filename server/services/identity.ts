import { prisma } from '@/lib/db';
import { sanitizeUpload } from '@/lib/files';
import { encryptBuffer } from '@/lib/crypto';
import { flags } from '@/lib/env';
import { STORAGE_FOLDERS, buildStorageKey, deleteObject, putObject } from '@/lib/storage';
import { recordAudit } from '@/lib/audit';
import { canReviewBoth } from '@/lib/rbac';
import type { IdentityInput } from '@/lib/validation';
import { CARD_FEE_SDG, ServiceError } from './payment';
import { issueCardForMember } from './card';
import { sendMembershipUpdate } from './email';
import { markFileReviewed, recordStoredFile, retirePreviousFiles } from './files';

type Meta = { ip?: string | null; userAgent?: string | null };

export async function submitIdentity(input: {
  memberId: string;
  data: IdentityInput;
  photo: File;
  idDocument: File;
  meta?: Meta;
}) {
  const member = await prisma.member.findUnique({
    where: { id: input.memberId },
    include: { verification: true },
  });
  if (!member) throw new ServiceError('MEMBER_NOT_FOUND');
  if (member.accountStatus !== 'ACTIVE') throw new ServiceError('ACCOUNT_NOT_ACTIVE');
  const plan = await prisma.membershipPlan.findUnique({ where: { tier: member.tier } });
  const approvedCardPayment = member.tier === 'SUPPORTER'
    ? await prisma.payment.findFirst({
        where: { memberId: input.memberId, purpose: 'CARD', status: 'APPROVED', expectedAmount: CARD_FEE_SDG },
        select: { id: true },
      })
    : null;
  if (!plan?.includesCard && !approvedCardPayment) throw new ServiceError('CARD_PAYMENT_REQUIRED');
  if (member.tierExpiresAt && member.tierExpiresAt.getTime() < Date.now()) throw new ServiceError('TIER_EXPIRED');
  if (member.verification?.status === 'APPROVED') throw new ServiceError('IDENTITY_ALREADY_APPROVED');
  if (member.verification?.status === 'UNDER_REVIEW') throw new ServiceError('IDENTITY_UNDER_REVIEW');

  const photo = await sanitizeUpload(input.photo).catch((error: Error) => {
    throw new ServiceError(error.message);
  });
  const document = await sanitizeUpload(input.idDocument).catch((error: Error) => {
    throw new ServiceError(error.message);
  });
  if (photo.contentType === 'application/pdf') throw new ServiceError('PHOTO_MUST_BE_IMAGE');

  const photoKey = buildStorageKey(STORAGE_FOLDERS.identityDocuments, photo.extension);
  const documentKey = buildStorageKey(STORAGE_FOLDERS.identityDocuments, document.extension);
  if (!flags.encryption) throw new ServiceError('FILE_ENCRYPTION_UNAVAILABLE');

  await putObject(photoKey, encryptBuffer(photo.buffer), photo.contentType);
  await putObject(documentKey, encryptBuffer(document.buffer), document.contentType);

  const purgeSetting = await prisma.siteSetting.findUnique({ where: { key: 'identity.autoPurgeDays' } });
  const purgeDays = Number(purgeSetting?.value ?? 0);

  const verification = await prisma.$transaction(async (tx) => {
    const saved = await tx.identityVerification.upsert({
      where: { memberId: input.memberId },
      create: {
        memberId: input.memberId,
        photoKey,
        idDocKey: documentKey,
        idType: input.data.idType,
        fullNameOnId: input.data.fullNameOnId,
        consentAt: new Date(),
        status: 'UNDER_REVIEW',
        rejectReason: null,
        reviewedById: null,
        reviewedAt: null,
        purgeAfter: purgeDays > 0 ? new Date(Date.now() + purgeDays * 86_400_000) : null,
      },
      update: {
        photoKey,
        idDocKey: documentKey,
        idType: input.data.idType,
        fullNameOnId: input.data.fullNameOnId,
        consentAt: new Date(),
        status: 'UNDER_REVIEW',
        rejectReason: null,
        reviewedById: null,
        reviewedAt: null,
        purgeAfter: purgeDays > 0 ? new Date(Date.now() + purgeDays * 86_400_000) : null,
      },
    });
    await retirePreviousFiles(tx, { memberId: input.memberId, fileType: 'IDENTITY_DOCUMENT' });
    await recordStoredFile(tx, {
      memberId: input.memberId,
      fileType: 'IDENTITY_DOCUMENT',
      fileName: input.photo.name,
      fileKey: photoKey,
      fileSize: photo.buffer.length,
      mimeType: photo.contentType,
    });
    await recordStoredFile(tx, {
      memberId: input.memberId,
      fileType: 'IDENTITY_DOCUMENT',
      fileName: input.idDocument.name,
      fileKey: documentKey,
      fileSize: document.buffer.length,
      mimeType: document.contentType,
    });
    await tx.notification.create({
      data: {
        memberId: input.memberId,
        title: 'تم استلام بيانات الهوية',
        body: 'بياناتك قيد المراجعة من مسؤول العضوية. سيصلك إشعار بعد الاعتماد.',
      },
    });
    return saved;
  });

  await recordAudit({
    actorId: input.memberId,
    actorRole: 'MEMBER',
    action: 'IDENTITY_SUBMITTED',
    targetType: 'IdentityVerification',
    targetId: verification.id,
    details: { idType: verification.idType },
    ...input.meta,
  });

  await sendMembershipUpdate(
    member.email,
    member.fullName,
    'تم استلام بيانات الهوية',
    'استلمنا بيانات الهوية الخاصة بك، وهي قيد المراجعة.',
  );

  return verification;
}

export async function reviewIdentity(input: {
  verificationId: string;
  decision: 'APPROVED' | 'REJECTED';
  reason?: string;
  actor: { id: string; role: string };
  meta?: Meta;
}) {
  const verification = await prisma.identityVerification.findUnique({
    where: { id: input.verificationId },
    include: { member: true },
  });
  if (!verification) throw new ServiceError('VERIFICATION_NOT_FOUND');
  if (verification.status !== 'UNDER_REVIEW') throw new ServiceError('VERIFICATION_ALREADY_REVIEWED');
  if (input.decision === 'REJECTED' && !input.reason) throw new ServiceError('REASON_REQUIRED');

  if (input.decision === 'APPROVED' && !canReviewBoth(input.actor.role)) {
    const approvedPayment = await prisma.payment.findFirst({
      where: { memberId: verification.memberId, status: 'APPROVED', reviewedById: input.actor.id },
      select: { id: true },
    });
    if (approvedPayment) throw new ServiceError('SEPARATION_OF_DUTIES');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.identityVerification.update({
      where: { id: verification.id },
      data: {
        status: input.decision,
        rejectReason: input.decision === 'REJECTED' ? (input.reason ?? null) : null,
        reviewedById: input.actor.id,
        reviewedAt: new Date(),
      },
    });
    await markFileReviewed(
      tx,
      { memberId: verification.memberId, fileType: 'IDENTITY_DOCUMENT' },
      input.actor.id,
    );
    await tx.notification.create({
      data: {
        memberId: verification.memberId,
        title: input.decision === 'APPROVED' ? 'تم اعتماد التحقق من الهوية' : 'تم رفض التحقق من الهوية',
        body:
          input.decision === 'APPROVED'
            ? 'تم اعتماد هويتك، وسيتم إصدار بطاقتك الإلكترونية تلقائياً.'
            : `لم يُعتمد التحقق. ${input.reason ?? ''}`.trim(),
      },
    });
    return saved;
  });

  await recordAudit({
    actorId: input.actor.id,
    actorRole: input.actor.role,
    action: input.decision === 'APPROVED' ? 'IDENTITY_APPROVED' : 'IDENTITY_REJECTED',
    targetType: 'IdentityVerification',
    targetId: verification.id,
    details: { memberId: verification.memberId, reason: input.reason ?? null },
    ...input.meta,
  });

  if (input.decision === 'APPROVED') {
    try {
      await issueCardForMember(verification.memberId, input.actor, input.meta);
    } catch (error) {
      console.error('[identity] automatic card issue failed', (error as Error).message);
    }
  }

  await sendMembershipUpdate(
    verification.member.email,
    verification.member.fullName,
    input.decision === 'APPROVED' ? 'تم اعتماد التحقق من الهوية' : 'تم رفض التحقق من الهوية',
    input.decision === 'APPROVED'
      ? 'تم اعتماد هويتك وسيتم إصدار بطاقتك الإلكترونية.'
      : `لم يُعتمد التحقق من الهوية. ${input.reason ?? ''}`,
  );

  return updated;
}

export async function purgeIdentityFiles(memberId: string): Promise<void> {
  const verification = await prisma.identityVerification.findUnique({ where: { memberId } });
  if (!verification) return;
  for (const key of [verification.photoKey, verification.idDocKey]) {
    if (!key) continue;
    await deleteObject(key).catch(() => undefined);
  }
  await prisma.identityVerification.update({
    where: { id: verification.id },
    data: { photoKey: null, idDocKey: null },
  });
}

export async function getPendingIdentities() {
  return prisma.identityVerification.findMany({
    where: { status: 'UNDER_REVIEW' },
    orderBy: { createdAt: 'asc' },
    include: { member: { select: { fullName: true, membershipNo: true, tier: true, email: true } } },
  });
}
