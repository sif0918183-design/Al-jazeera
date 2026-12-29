'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import type { Role } from '@prisma/client';
import { prisma } from '@/lib/db';
import { requirePermission } from '@/lib/session';
import { recordAudit, requestMeta } from '@/lib/audit';
import { sanitizeHtml } from '@/lib/sanitize';
import { newsSchema, planSchema, reviewSchema, settingsSchema, statementSchema } from '@/lib/validation/index';
import { ui } from '@/lib/i18n/ar';
import { reviewPayment, ServiceError } from '@/server/services/payment';
import { reviewIdentity } from '@/server/services/identity';
import { issueCardForMember } from '@/server/services/card';
import { serviceErrorMessage } from '@/lib/error-messages';
import { hasVerifiedEmail } from '@/server/services/registration';
import type { ActionState } from './types';

export async function reviewPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('payments:review');
  const parsed = reviewSchema.safeParse({
    decision: formData.get('decision'),
    reason: formData.get('reason') ?? '',
  });
  if (!parsed.success) return { ok: false, message: ui.errors.invalidInput };
  if (parsed.data.decision === 'REJECTED' && !parsed.data.reason) {
    return { ok: false, message: 'يجب إدخال سبب الرفض.' };
  }

  const paymentId = String(formData.get('paymentId') ?? '');
  try {
    await reviewPayment({
      paymentId,
      decision: parsed.data.decision,
      reason: parsed.data.reason || undefined,
      actor: { id: admin.id, role: admin.role },
      meta: requestMeta(await headers()),
    });
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, message: serviceErrorMessage(error.code) };
    throw error;
  }

  revalidatePath('/admin/payments');
  revalidatePath('/admin');
  redirect(`/admin/payments?done=${parsed.data.decision === 'APPROVED' ? 'approved' : 'rejected'}`);
}

export async function reviewIdentityAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('identity:review');
  const parsed = reviewSchema.safeParse({
    decision: formData.get('decision'),
    reason: formData.get('reason') ?? '',
  });
  if (!parsed.success) return { ok: false, message: ui.errors.invalidInput };
  if (parsed.data.decision === 'REJECTED' && !parsed.data.reason) {
    return { ok: false, message: 'يجب إدخال سبب الرفض.' };
  }

  try {
    await reviewIdentity({
      verificationId: String(formData.get('verificationId') ?? ''),
      decision: parsed.data.decision,
      reason: parsed.data.reason || undefined,
      actor: { id: admin.id, role: admin.role },
      meta: requestMeta(await headers()),
    });
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, message: serviceErrorMessage(error.code) };
    throw error;
  }

  revalidatePath('/admin/identity');
  revalidatePath('/admin/cards');
  redirect(`/admin/identity?done=${parsed.data.decision === 'APPROVED' ? 'approved' : 'rejected'}`);
}

export async function issueCardAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('cards:manage');
  const memberId = String(formData.get('memberId') ?? '');
  try {
    await issueCardForMember(memberId, { id: admin.id, role: admin.role }, requestMeta(await headers()));
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, message: serviceErrorMessage(error.code) };
    return { ok: false, message: serviceErrorMessage((error as Error).message) };
  }
  revalidatePath('/admin/cards');
  return { ok: true, message: 'تم إصدار البطاقة.' };
}

export async function revokeCardAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('cards:manage');
  const cardId = String(formData.get('cardId') ?? '');
  const card = await prisma.membershipCard.findUnique({ where: { id: cardId } });
  if (!card) return { ok: false, message: 'البطاقة غير موجودة.' };

  await prisma.membershipCard.update({ where: { id: cardId }, data: { status: 'REVOKED' } });
  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'CARD_REVOKED',
    targetType: 'MembershipCard',
    targetId: cardId,
    details: { memberId: card.memberId },
    ...requestMeta(await headers()),
  });
  revalidatePath('/admin/cards');
  return { ok: true, message: 'تم إلغاء البطاقة.' };
}

export async function changeMemberStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('members:manage');
  const memberId = String(formData.get('memberId') ?? '');
  const action = String(formData.get('action') ?? '');
  if (!['suspend', 'activate'].includes(action)) return { ok: false, message: ui.errors.invalidInput };

  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) return { ok: false, message: 'العضو غير موجود.' };
  if (member.role === 'SUPER_ADMIN' && admin.role !== 'SUPER_ADMIN') {
    return { ok: false, message: ui.errors.forbidden };
  }
  if (action === 'activate' && !hasVerifiedEmail(member.emailVerified)) {
    return {
      ok: false,
      message:
        'لا يمكن تفعيل حساب لم يؤكد بريده الإلكتروني. اطلب من العضو تأكيد البريد أولاً، ثم أعد المحاولة.',
    };
  }

  await prisma.member.update({
    where: { id: memberId },
    data: { accountStatus: action === 'suspend' ? 'SUSPENDED' : 'ACTIVE' },
  });
  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: action === 'suspend' ? 'MEMBER_SUSPENDED' : 'MEMBER_ACTIVATED',
    targetType: 'Member',
    targetId: memberId,
    details: {},
    ...requestMeta(await headers()),
  });
  revalidatePath('/admin/members');
  return { ok: true, message: 'تم تحديث حالة العضو.' };
}

export async function changeMemberRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('roles:manage');
  const memberId = String(formData.get('memberId') ?? '');
  const role = String(formData.get('role') ?? '') as Role;
  const allowed: Role[] = [
    'MEMBER',
    'MEMBERSHIP_ADMIN',
    'FINANCE_ADMIN',
    'CONTENT_EDITOR',
    'VOLUNTEER_ADMIN',
    'SUPER_ADMIN',
  ];
  if (!allowed.includes(role)) return { ok: false, message: ui.errors.invalidInput };

  await prisma.member.update({ where: { id: memberId }, data: { role } });
  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'ROLE_CHANGED',
    targetType: 'Member',
    targetId: memberId,
    details: { role },
    ...requestMeta(await headers()),
  });
  revalidatePath('/admin/members');
  return { ok: true, message: 'تم تحديث الدور.' };
}

export async function saveStatementAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const parsed = statementSchema.safeParse({
    statementNo: formData.get('statementNo'),
    title: formData.get('title'),
    slug: formData.get('slug'),
    content: formData.get('content'),
    coverImage: formData.get('coverImage') || null,
    issuedAt: formData.get('issuedAt'),
    publishedAt: formData.get('publishedAt') || null,
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const id = String(formData.get('id') ?? '');
  const content = sanitizeHtml(parsed.data.content);
  const data = { ...parsed.data, content, publishedAt: parsed.data.publishedAt ?? new Date() };

  try {
    if (id) await prisma.statement.update({ where: { id }, data });
    else await prisma.statement.create({ data });
  } catch {
    return { ok: false, message: 'تعذّر الحفظ. تحقق من أن رقم البيان والرابط غير مستخدمين.' };
  }

  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: id ? 'STATEMENT_UPDATED' : 'STATEMENT_CREATED',
    targetType: 'Statement',
    targetId: id || parsed.data.slug,
    details: { statementNo: parsed.data.statementNo },
  });
  revalidatePath('/statements');
  revalidatePath('/admin/content');
  return { ok: true, message: 'تم حفظ البيان.' };
}

export async function saveNewsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const parsed = newsSchema.safeParse({
    title: formData.get('title'),
    slug: formData.get('slug'),
    excerpt: formData.get('excerpt'),
    content: formData.get('content'),
    coverImage: formData.get('coverImage') || null,
    type: formData.get('type'),
    publishedAt: formData.get('publishedAt') || null,
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const id = String(formData.get('id') ?? '');
  const data = {
    ...parsed.data,
    content: sanitizeHtml(parsed.data.content),
    publishedAt: parsed.data.publishedAt ?? new Date(),
  };

  try {
    if (id) await prisma.newsPost.update({ where: { id }, data });
    else await prisma.newsPost.create({ data });
  } catch {
    return { ok: false, message: 'تعذّر الحفظ. تحقق من أن الرابط غير مستخدم.' };
  }

  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: id ? 'NEWS_UPDATED' : 'NEWS_CREATED',
    targetType: 'NewsPost',
    targetId: id || parsed.data.slug,
    details: {},
  });
  revalidatePath('/news');
  revalidatePath('/admin/content');
  return { ok: true, message: 'تم حفظ الخبر.' };
}

export async function deleteContentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const type = String(formData.get('type') ?? '');
  const id = String(formData.get('id') ?? '');
  if (!id) return { ok: false, message: ui.errors.invalidInput };

  if (type === 'statement') await prisma.statement.delete({ where: { id } }).catch(() => null);
  if (type === 'news') await prisma.newsPost.delete({ where: { id } }).catch(() => null);

  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'CONTENT_DELETED',
    targetType: type === 'statement' ? 'Statement' : 'NewsPost',
    targetId: id,
    details: {},
  });
  revalidatePath('/statements');
  revalidatePath('/news');
  revalidatePath('/admin/content');
  return { ok: true, message: 'تم الحذف.' };
}

export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('settings:manage');
  const parsed = settingsSchema.safeParse({
    bankName: formData.get('bankName'),
    bankAccountNumber: formData.get('bankAccountNumber'),
    bankBeneficiary: formData.get('bankBeneficiary'),
    supportMessage: formData.get('supportMessage'),
    contactEmail: formData.get('contactEmail'),
    tagline: formData.get('tagline'),
    cardShowPhoto: formData.get('cardShowPhoto') === 'on',
    identityAutoPurgeDays: formData.get('identityAutoPurgeDays') ?? 0,
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const entries: [string, string][] = [
    ['bank.name', parsed.data.bankName],
    ['bank.accountNumber', parsed.data.bankAccountNumber],
    ['bank.beneficiary', parsed.data.bankBeneficiary],
    ['support.bankMessage', parsed.data.supportMessage],
    ['contact.email', parsed.data.contactEmail],
    ['site.tagline', parsed.data.tagline],
    ['card.showPhoto', String(parsed.data.cardShowPhoto)],
    ['identity.autoPurgeDays', String(parsed.data.identityAutoPurgeDays)],
  ];

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.siteSetting.upsert({
        where: { key },
        create: { key, value, updatedBy: admin.id },
        update: { value, updatedBy: admin.id },
      }),
    ),
  );

  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'SETTINGS_UPDATED',
    targetType: 'SiteSetting',
    targetId: 'global',
    details: { keys: entries.map(([key]) => key) },
  });
  revalidatePath('/membership');
  revalidatePath('/support');
  revalidatePath('/dashboard/payment');
  revalidatePath('/admin/settings');
  return { ok: true, message: 'تم حفظ الإعدادات.' };
}

export async function updatePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('settings:manage');
  const parsed = planSchema.safeParse({
    tier: formData.get('tier'),
    priceSdg: formData.get('priceSdg'),
    durationDays: formData.get('durationDays') ?? 0,
    includesCard: formData.get('includesCard') === 'on',
    benefits: formData.get('benefits') ?? '',
  });
  if (!parsed.success) return { ok: false, message: ui.errors.invalidInput };

  const benefits = parsed.data.benefits
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  await prisma.membershipPlan.update({
    where: { tier: parsed.data.tier },
    data: {
      priceSdg: parsed.data.priceSdg,
      durationDays: parsed.data.durationDays > 0 ? parsed.data.durationDays : null,
      includesCard: parsed.data.includesCard,
      benefits,
    },
  });

  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'PLAN_UPDATED',
    targetType: 'MembershipPlan',
    targetId: parsed.data.tier,
    details: { priceSdg: parsed.data.priceSdg },
  });
  revalidatePath('/membership');
  revalidatePath('/admin/settings');
  return { ok: true, message: 'تم حفظ الفئة.' };
}

// Plain FormData wrappers for native <form action> usage in server components.
export async function revokeCardFormAction(formData: FormData): Promise<void> {
  await revokeCardAction(null, formData);
}

export async function changeMemberStatusFormAction(formData: FormData): Promise<void> {
  await changeMemberStatusAction(null, formData);
}

export async function changeMemberRoleFormAction(formData: FormData): Promise<void> {
  await changeMemberRoleAction(null, formData);
}

export async function deleteContentFormAction(formData: FormData): Promise<void> {
  await deleteContentAction(null, formData);
}
