import { describe, expect, it } from 'vitest';
import { computeTierExpiry, getMembershipProgress } from '@/server/services/membership';

const future = new Date(Date.now() + 10 * 86_400_000);
const past = new Date(Date.now() - 86_400_000);

const paidBase = {
  accountStatus: 'ACTIVE',
  tier: 'ACTIVE',
  tierExpiresAt: future,
  planIncludesCard: true,
};

describe('computeTierExpiry', () => {
  it('adds the plan duration', () => {
    const from = new Date('2026-01-01T00:00:00Z');
    expect(computeTierExpiry(from, 30)?.toISOString()).toBe('2026-01-31T00:00:00.000Z');
  });

  it('returns null for plans without an expiry', () => {
    expect(computeTierExpiry(new Date(), null)).toBeNull();
    expect(computeTierExpiry(new Date(), 0)).toBeNull();
  });
});

describe('membership progress', () => {
  it('marks a fully completed paid membership at 100%', () => {
    const progress = getMembershipProgress({
      ...paidBase,
      payment: { status: 'APPROVED' },
      verification: { status: 'APPROVED' },
      card: { status: 'ACTIVE' },
    });
    expect(progress.percent).toBe(100);
    expect(progress.overall).toBe('البطاقة صادرة');
    expect(progress.nextAction?.href).toBe('/dashboard/card');
  });

  it('points to payment when nothing is uploaded yet', () => {
    const progress = getMembershipProgress({
      accountStatus: 'ACTIVE',
      tier: 'SUPPORTER',
      tierExpiresAt: null,
      planIncludesCard: false,
    });
    expect(progress.percent).toBe(25);
    expect(progress.overall).toBe('يمكنك طلب استخراج البطاقة');
    expect(progress.nextAction?.href).toBe('/dashboard/payment?purpose=CARD');
    expect(progress.steps.filter((step) => step.state === 'notRequired')).toHaveLength(2);
  });

  it('tracks the separate card fee for a general member', () => {
    const pending = getMembershipProgress({
      accountStatus: 'ACTIVE',
      tier: 'SUPPORTER',
      tierExpiresAt: null,
      planIncludesCard: false,
      cardPayment: { status: 'UNDER_REVIEW' },
    });
    expect(pending.overall).toBe('بانتظار مراجعة رسم البطاقة');

    const approved = getMembershipProgress({
      accountStatus: 'ACTIVE',
      tier: 'SUPPORTER',
      tierExpiresAt: null,
      planIncludesCard: false,
      cardPayment: { status: 'APPROVED' },
    });
    expect(approved.overall).toBe('أكمل بيانات البطاقة الإلكترونية');
    expect(approved.nextAction?.href).toBe('/dashboard/identity');
  });

  it('reports under review and rejected states for a lapsed tier', () => {
    const lapsed = { ...paidBase, tierExpiresAt: past };
    const underReview = getMembershipProgress({ ...lapsed, payment: { status: 'UNDER_REVIEW' } });
    expect(underReview.overall).toBe('بانتظار مراجعة الدفع');

    const rejected = getMembershipProgress({ ...lapsed, payment: { status: 'REJECTED' } });
    expect(rejected.overall).toBe('تم رفض إشعار الدفع');
    expect(rejected.nextAction?.href).toBe('/dashboard/payment');
  });

  it('keeps an active tier marked as paid while a renewal is under review', () => {
    const progress = getMembershipProgress({ ...paidBase, payment: { status: 'UNDER_REVIEW' } });
    expect(progress.steps.find((step) => step.key === 'payment')?.state).toBe('done');
  });

  it('asks for identity once payment is approved', () => {
    const progress = getMembershipProgress({ ...paidBase, payment: { status: 'APPROVED' } });
    expect(progress.overall).toBe('أكمل بيانات البطاقة الإلكترونية');
    expect(progress.percent).toBe(50);
  });

  it('treats an expired paid tier as unpaid', () => {
    const progress = getMembershipProgress({ ...paidBase, tierExpiresAt: past, payment: { status: 'APPROVED' } });
    expect(progress.overall).toBe('اشتراكك منتهٍ — جدّد العضوية');
    expect(progress.steps.find((step) => step.key === 'payment')?.state).toBe('pending');
  });

  it('blocks the flow until the email is confirmed', () => {
    const progress = getMembershipProgress({ ...paidBase, accountStatus: 'PENDING_EMAIL_VERIFICATION' });
    expect(progress.overall).toBe('بانتظار تأكيد البريد الإلكتروني');
    expect(progress.nextAction?.href).toBe('/verify-email');
  });
});
