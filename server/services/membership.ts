import type { AccountStatus, CardStatus, PaymentStatus, Prisma, ReviewStatus, Tier } from '@prisma/client';
import { addDays, isPast } from '@/lib/utils';
import { tiers } from '@/lib/i18n/ar';

export type ProgressStepState = 'done' | 'pending' | 'underReview' | 'rejected' | 'notRequired';

export type ProgressStep = {
  key: 'email' | 'payment' | 'identity' | 'card';
  label: string;
  state: ProgressStepState;
  hint?: string;
};

export type ProgressInput = {
  accountStatus: AccountStatus | string;
  tier: Tier | string;
  tierExpiresAt: Date | null;
  planIncludesCard: boolean;
  payment?: { status: PaymentStatus | string } | null;
  cardPayment?: { status: PaymentStatus | string } | null;
  verification?: { status: ReviewStatus | string } | null;
  card?: { status: CardStatus | string } | null;
};

export type MembershipProgress = {
  steps: ProgressStep[];
  percent: number;
  overall: string;
  nextAction: { href: string; label: string } | null;
};

export function getMembershipProgress(input: ProgressInput): MembershipProgress {
  const emailVerified = input.accountStatus !== 'PENDING_EMAIL_VERIFICATION';
  const needsCard = input.planIncludesCard && input.tier !== 'SUPPORTER';
  const tierActive = input.tier !== 'SUPPORTER' && !isPast(input.tierExpiresAt);

  const steps: ProgressStep[] = [
    { key: 'email', label: 'تأكيد البريد الإلكتروني', state: emailVerified ? 'done' : 'pending' },
  ];

  if (!needsCard && input.tier === 'SUPPORTER' && input.cardPayment?.status === 'APPROVED') {
    const verificationState: ProgressStepState =
      input.verification?.status === 'APPROVED' ? 'done'
        : input.verification?.status === 'UNDER_REVIEW' ? 'underReview'
          : input.verification?.status === 'REJECTED' ? 'rejected' : 'pending';
    const cardState: ProgressStepState = input.card?.status === 'ACTIVE' ? 'done' : 'pending';
    steps.push(
      { key: 'payment', label: 'رسم البطاقة', state: 'done' },
      { key: 'identity', label: 'التحقق من الهوية', state: verificationState },
      { key: 'card', label: 'البطاقة الإلكترونية', state: cardState },
    );
    const overall = !emailVerified ? 'بانتظار تأكيد البريد الإلكتروني'
      : verificationState === 'underReview' ? 'بانتظار مراجعة الهوية'
        : verificationState === 'rejected' ? 'تم رفض التحقق من الهوية'
          : verificationState === 'pending' ? 'أكمل بيانات البطاقة الإلكترونية'
            : cardState === 'done' ? 'البطاقة صادرة' : 'بانتظار إصدار البطاقة';
    const nextAction = !emailVerified ? { href: '/verify-email', label: 'أكمل تأكيد البريد' }
      : verificationState === 'pending' || verificationState === 'rejected' ? { href: '/dashboard/identity', label: 'أكمل بيانات البطاقة' }
        : cardState === 'done' ? { href: '/dashboard/card', label: 'عرض البطاقة' } : null;
    return { steps, percent: Math.round((steps.filter((step) => step.state === 'done').length / steps.length) * 100), overall, nextAction };
  }

  if (!needsCard) {
    const feeState = input.cardPayment?.status === 'UNDER_REVIEW' ? 'underReview'
      : input.cardPayment?.status === 'REJECTED' ? 'rejected' : 'pending';
    steps.push(
      { key: 'payment', label: 'رسم استخراج البطاقة', state: feeState },
      { key: 'identity', label: 'التحقق من الهوية', state: 'notRequired' },
      { key: 'card', label: 'البطاقة الإلكترونية', state: 'notRequired' },
    );
    const overall = !emailVerified ? 'بانتظار تأكيد البريد الإلكتروني'
      : feeState === 'underReview' ? 'بانتظار مراجعة رسم البطاقة'
        : feeState === 'rejected' ? 'تم رفض إشعار رسم البطاقة' : 'يمكنك طلب استخراج البطاقة';
    const nextAction = !emailVerified ? { href: '/verify-email', label: 'أكمل تأكيد البريد' }
      : feeState === 'underReview' ? null : { href: '/dashboard/payment?purpose=CARD', label: 'طلب استخراج البطاقة' };
    return { steps, percent: emailVerified ? 25 : 0, overall, nextAction };
  }

  const paymentState: ProgressStepState = !tierActive
    ? input.payment?.status === 'UNDER_REVIEW'
      ? 'underReview'
      : input.payment?.status === 'REJECTED'
        ? 'rejected'
        : 'pending'
    : 'done';

  const verificationState: ProgressStepState =
    input.verification?.status === 'APPROVED'
      ? 'done'
      : input.verification?.status === 'UNDER_REVIEW'
        ? 'underReview'
        : input.verification?.status === 'REJECTED'
          ? 'rejected'
          : 'pending';

  const cardState: ProgressStepState =
    input.card?.status === 'ACTIVE'
      ? 'done'
      : input.card?.status === 'REVOKED'
        ? 'rejected'
        : input.card?.status === 'EXPIRED'
          ? 'pending'
          : 'pending';

  steps.push(
    { key: 'payment', label: 'اعتماد الدفع', state: paymentState },
    { key: 'identity', label: 'التحقق من الهوية', state: verificationState },
    { key: 'card', label: 'البطاقة الإلكترونية', state: cardState },
  );

  let overall = 'عضو داعم نشط';
  let nextAction: MembershipProgress['nextAction'] = null;

  if (!emailVerified) {
    overall = 'بانتظار تأكيد البريد الإلكتروني';
    nextAction = { href: '/verify-email', label: 'أكمل تأكيد البريد' };
  } else if (paymentState === 'underReview') {
    overall = 'بانتظار مراجعة الدفع';
  } else if (paymentState === 'rejected') {
    overall = 'تم رفض إشعار الدفع';
    nextAction = { href: '/dashboard/payment', label: 'أعد رفع الإشعار' };
  } else if (paymentState === 'pending') {
    const expired = input.tier !== 'SUPPORTER' && Boolean(input.tierExpiresAt) && isPast(input.tierExpiresAt);
    overall = expired ? 'اشتراكك منتهٍ — جدّد العضوية' : 'بانتظار رفع إشعار الدفع';
    nextAction = { href: '/dashboard/payment', label: expired ? 'جدّد العضوية' : 'ارفع إشعار الدفع' };
  } else if (verificationState === 'underReview') {
    overall = 'بانتظار مراجعة الهوية';
  } else if (verificationState === 'rejected') {
    overall = 'تم رفض التحقق من الهوية';
    nextAction = { href: '/dashboard/identity', label: 'أعد رفع بيانات الهوية' };
  } else if (verificationState === 'pending') {
    overall = 'أكمل بيانات البطاقة الإلكترونية';
    nextAction = { href: '/dashboard/identity', label: 'أكمل بيانات البطاقة' };
  } else if (cardState === 'done') {
    overall = 'البطاقة صادرة';
    nextAction = { href: '/dashboard/card', label: 'عرض البطاقة' };
  } else if (cardState === 'pending') {
    overall = 'بانتظار إصدار البطاقة';
  }

  const relevant = steps.filter((step) => step.state !== 'notRequired');
  const done = relevant.filter((step) => step.state === 'done').length;

  return {
    steps,
    percent: relevant.length === 0 ? 0 : Math.round((done / relevant.length) * 100),
    overall,
    nextAction,
  };
}

/**
 * Generates TJ-YYYY-NNNNNN inside the caller's transaction. Numbers issued outside the
 * counter (seed data, manual imports) are skipped so the unique constraint never trips.
 */
export async function nextMembershipNumber(tx: Prisma.TransactionClient, date = new Date()): Promise<string> {
  const year = date.getFullYear();
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const counter = await tx.membershipCounter.upsert({
      where: { year },
      create: { year, lastValue: 1 },
      update: { lastValue: { increment: 1 } },
    });
    const candidate = `TJ-${year}-${String(counter.lastValue).padStart(6, '0')}`;
    const taken = await tx.member.findUnique({ where: { membershipNo: candidate }, select: { id: true } });
    if (!taken) return candidate;
  }
  throw new Error('MEMBERSHIP_NUMBER_EXHAUSTED');
}

/** Aligns the yearly counter with numbers already present in the database. */
export async function syncMembershipCounter(tx: Prisma.TransactionClient, date = new Date()): Promise<void> {
  const year = date.getFullYear();
  const prefix = `TJ-${year}-`;
  const existing = await tx.member.findMany({
    where: { membershipNo: { startsWith: prefix } },
    select: { membershipNo: true },
  });
  const highest = existing.reduce((max, member) => {
    const suffix = Number(member.membershipNo.slice(prefix.length));
    return Number.isFinite(suffix) && suffix > max ? suffix : max;
  }, 0);
  if (highest === 0) return;
  await tx.membershipCounter.upsert({
    where: { year },
    create: { year, lastValue: highest },
    update: { lastValue: highest },
  });
}

export function computeTierExpiry(from: Date, durationDays: number | null): Date | null {
  return durationDays && durationDays > 0 ? addDays(from, durationDays) : null;
}

export function tierLabel(tier: Tier | string): string {
  return tiers[tier] ?? String(tier);
}
