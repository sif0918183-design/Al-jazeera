import type { Payment, Tier } from '@prisma/client';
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
import { issueCardForMember } from './card';

export const CARD_FEE_SDG = 50_000;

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
  data: Omit<PaymentRequestInput, 'tier'> & { tier: Tier };
  purpose?: 'MEMBERSHIP' | 'CARD';
  receipt: File;
  meta?: Meta;
}): Promise<Payment> {
  const purpose = input.purpose ?? 'MEMBERSHIP';
  const member = await prisma.member.findUnique({
    where: { id: input.memberId },
    select: { tier: true, card: { select: { status: true } } },
  });
  if (!member) throw new ServiceError('MEMBER_NOT_FOUND');

  const plan = purpose === 'MEMBERSHIP'
    ? await prisma.membershipPlan.findUnique({ where: { tier: input.data.tier } })
    : null;
  if (purpose === 'MEMBERSHIP' && (!plan || !plan.active || input.data.tier === 'SUPPORTER')) {
    throw new ServiceError('PLAN_UNAVAILABLE');
  }
  if (purpose === 'CARD') {
    if (member.tier !== 'SUPPORTER' || input.data.tier !== member.tier) {
      throw new ServiceError('CARD_PURPOSE_INVALID');
    }
    if (member.card?.status === 'ACTIVE') throw new ServiceError('CARD_ALREADY_ISSUED');
  }

  const expectedAmount = purpose === 'CARD' ? CARD_FEE_SDG : plan!.priceSdg;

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
        tier: purpose === 'CARD' ? member.tier : input.data.tier,
        purpose,
        expectedAmount,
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
    details: { tier: payment.tier, purpose: payment.purpose, amount: payment.transferAmount },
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
      member: { include: { verification: { select: { reviewedById: true, status: true } } } },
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

  const plan = payment.purpose === 'MEMBERSHIP' && payment.tier !== 'ORGANIZED'
    ? await prisma.membershipPlan.findUnique({ where: { tier: payment.tier, active: true } })
    : null;
  if (payment.purpose === 'MEMBERSHIP' && (!plan || payment.tier === 'ORGANIZED')) {
    throw new ServiceError('PLAN_UNAVAILABLE');
  }
  if (payment.purpose === 'CARD' && (payment.expectedAmount !== CARD_FEE_SDG || payment.member.tier !== 'SUPPORTER')) {
    throw new ServiceError('CARD_PURPOSE_INVALID');
  }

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

    if (input.decision === 'APPROVED' && payment.purpose === 'MEMBERSHIP' && plan) {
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
            ? (payment.purpose === 'CARD'
                ? 'تم اعتماد رسم استخراج البطاقة. إذا اكتمل التحقق من الهوية فستصدر البطاقة.'
                : 'تم اعتماد اشتراكك. يمكنك الآن إكمال بيانات البطاقة الإلكترونية إن لم تكن موثّقاً.')
            : `لم يُعتمد الإشعار. ${input.reason ?? ''}`.trim(),
      },
    });

    return saved;
  });

  if (input.decision === 'APPROVED' && payment.purpose === 'CARD' && payment.member.verification?.status === 'APPROVED') {
    try {
      await issueCardForMember(payment.memberId, input.actor, input.meta);
    } catch (error) {
      console.error('[payment] card issuance deferred after approved card fee', (error as Error).message);
    }
  }

  await recordAudit({
    actorId: input.actor.id,
    actorRole: input.actor.role,
    action: input.decision === 'APPROVED' ? 'PAYMENT_APPROVED' : 'PAYMENT_REJECTED',
    targetType: 'Payment',
    targetId: payment.id,
    details: { memberId: payment.memberId, purpose: payment.purpose, reason: input.reason ?? null, amount: payment.transferAmount },
    ...input.meta,
  });

  await sendMembershipUpdate(
    payment.member.email,
    payment.member.fullName,
    input.decision === 'APPROVED' ? 'تم اعتماد الدفع' : 'تم رفض إشعار الدفع',
    input.decision === 'APPROVED'
      ? (payment.purpose === 'CARD' ? 'تم اعتماد رسم استخراج البطاقة.' : 'تم اعتماد اشتراكك بنجاح.')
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
