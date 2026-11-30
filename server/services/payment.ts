import type { Payment } from '@prisma/client';
import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';
import { sanitizeUpload } from '@/lib/files';
import { encryptBuffer, sha256 } from '@/lib/crypto';
import { STORAGE_FOLDERS, buildStorageKey, putObject } from '@/lib/storage';
import { recordAudit } from '@/lib/audit';
import { canReviewBoth } from '@/lib/rbac';
import type { PaymentRequestInput } from '@/lib/validation';
import { computeTierExpiry } from './membership';
import { getBankDetails } from './content';
import { sendMembershipUpdate } from './email';
import { markFileReviewed, recordStoredFile } from './files';

export class ServiceError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'ServiceError';
  }
}

type Meta = { ip?: string | null; userAgent?: string | null };

export async function createPaymentRequest(input: {
  memberId: string;
  memberName: string;
  memberEmail: string;
  data: PaymentRequestInput;
  receipt: File;
  meta?: Meta;
}): Promise<Payment> {
  const plan = await prisma.membershipPlan.findUnique({ where: { tier: input.data.tier } });
  if (!plan || !plan.active) throw new ServiceError('PLAN_UNAVAILABLE');

  const pending = await prisma.payment.findFirst({ where: { memberId: input.memberId, status: 'UNDER_REVIEW' } });
  if (pending) throw new ServiceError('PENDING_PAYMENT_EXISTS');

  const upload = await sanitizeUpload(input.receipt).catch((error: Error) => {
    throw new ServiceError(error.message);
  });
  const receiptHash = sha256(upload.buffer);
  const duplicate = await prisma.payment.findUnique({ where: { receiptHash } });
  if (duplicate) throw new ServiceError('DUPLICATE_RECEIPT');

  if (!flags.encryption) throw new ServiceError('FILE_ENCRYPTION_UNAVAILABLE');

  const bank = await getBankDetails();
  const key = buildStorageKey(STORAGE_FOLDERS.paymentReceipts, upload.extension);
  await putObject(key, encryptBuffer(upload.buffer), upload.contentType);

  const payment = await prisma.$transaction(async (tx) => {
    const created = await tx.payment.create({
      data: {
        memberId: input.memberId,
        tier: input.data.tier,
        expectedAmount: plan.priceSdg,
        transferAmount: input.data.transferAmount,
        transferDate: input.data.transferDate,
        referenceNo: input.data.referenceNo || null,
        memberNote: input.data.memberNote || null,
        bankSnapshot: { ...bank },
        receiptKey: key,
        receiptHash,
        status: 'UNDER_REVIEW',
      },
    });
    await recordStoredFile(tx, {
      memberId: input.memberId,
      fileType: 'PAYMENT_RECEIPT',
      fileName: input.receipt.name,
      fileKey: key,
      fileSize: upload.buffer.length,
      mimeType: upload.contentType,
    });
    await tx.notification.create({
      data: {
        memberId: input.memberId,
        title: 'تم استلام إشعار الدفع',
        body: 'طلبك قيد المراجعة من المسؤول المالي. سيصلك إشعار عند اعتماده.',
      },
    });
    return created;
  });

  await recordAudit({
    actorId: input.memberId,
    actorRole: 'MEMBER',
    action: 'PAYMENT_SUBMITTED',
    targetType: 'Payment',
    targetId: payment.id,
    details: { tier: payment.tier, amount: payment.transferAmount },
    ...input.meta,
  });

  await sendMembershipUpdate(
    input.memberEmail,
    input.memberName,
    'تم استلام إشعار الدفع',
    'استلمنا إشعار التحويل الخاص بك وهو قيد المراجعة من المسؤول المالي.',
  );

  return payment;
}

export async function reviewPayment(input: {
  paymentId: string;
  decision: 'APPROVED' | 'REJECTED';
  reason?: string;
  actor: { id: string; role: string };
  meta?: Meta;
}): Promise<Payment> {
  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: {
      member: { include: { verification: { select: { reviewedById: true } } } },
    },
  });
  if (!payment) throw new ServiceError('PAYMENT_NOT_FOUND');
  if (payment.status !== 'UNDER_REVIEW') throw new ServiceError('PAYMENT_ALREADY_REVIEWED');

  if (
    input.decision === 'APPROVED' &&
    payment.member.verification?.reviewedById === input.actor.id &&
    !canReviewBoth(input.actor.role)
  ) {
    throw new ServiceError('SEPARATION_OF_DUTIES');
  }

  const plan = await prisma.membershipPlan.findUnique({ where: { tier: payment.tier } });
  if (!plan) throw new ServiceError('PLAN_UNAVAILABLE');

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: input.decision,
        reviewedById: input.actor.id,
        reviewNote: input.reason || null,
        reviewedAt: new Date(),
      },
    });

    await markFileReviewed(tx, { memberId: payment.memberId, fileType: 'PAYMENT_RECEIPT' }, input.actor.id);

    if (input.decision === 'APPROVED') {
      const now = new Date();
      const base =
        payment.member.tierExpiresAt && payment.member.tierExpiresAt.getTime() > now.getTime()
          ? payment.member.tierExpiresAt
          : now;
      await tx.member.update({
        where: { id: payment.memberId },
        data: { tier: payment.tier, tierExpiresAt: computeTierExpiry(base, plan.durationDays) },
      });
    }

    await tx.notification.create({
      data: {
        memberId: payment.memberId,
        title: input.decision === 'APPROVED' ? 'تم اعتماد الدفع' : 'تم رفض إشعار الدفع',
        body:
          input.decision === 'APPROVED'
            ? 'تم اعتماد اشتراكك. يمكنك الآن إكمال بيانات البطاقة الإلكترونية إن لم تكن موثّقاً.'
            : `لم يُعتمد الإشعار. ${input.reason ?? ''}`.trim(),
      },
    });

    return saved;
  });

  await recordAudit({
    actorId: input.actor.id,
    actorRole: input.actor.role,
    action: input.decision === 'APPROVED' ? 'PAYMENT_APPROVED' : 'PAYMENT_REJECTED',
    targetType: 'Payment',
    targetId: payment.id,
    details: { memberId: payment.memberId, reason: input.reason ?? null, amount: payment.transferAmount },
    ...input.meta,
  });

  await sendMembershipUpdate(
    payment.member.email,
    payment.member.fullName,
    input.decision === 'APPROVED' ? 'تم اعتماد الدفع' : 'تم رفض إشعار الدفع',
    input.decision === 'APPROVED'
      ? 'تم اعتماد اشتراكك بنجاح.'
      : `لم يُعتمد إشعار الدفع. ${input.reason ?? 'يرجى رفع إشعار جديد.'}`,
  );

  return updated;
}

export async function getPendingPayments() {
  return prisma.payment.findMany({
    where: { status: 'UNDER_REVIEW' },
    orderBy: { createdAt: 'asc' },
    include: { member: { select: { fullName: true, membershipNo: true, email: true, tier: true } } },
  });
}

export async function getPaymentsForMember(memberId: string) {
  return prisma.payment.findMany({ where: { memberId }, orderBy: { createdAt: 'desc' } });
}
