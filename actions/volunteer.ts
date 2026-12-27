'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { rateLimit } from '@/lib/rate-limit';
import { recordAudit, requestMeta } from '@/lib/audit';
import { contactSchema, reviewSchema, volunteerSchema } from '@/lib/validation';
import { ui } from '@/lib/i18n/ar';
import { sendContactMessage } from '@/server/services/email';
import { requirePermission } from '@/lib/session';
import type { ActionState } from './types';

export async function applyVolunteerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: ui.errors.unauthorized };

  const limit = await rateLimit(`volunteer:${user.id}`, 3, 86_400);
  if (!limit.ok) return { ok: false, message: ui.errors.rateLimited };

  const skills = formData.getAll('skills').filter((value): value is string => typeof value === 'string');
  const parsed = volunteerSchema.safeParse({
    committee: formData.get('committee'),
    skills,
    motivation: formData.get('motivation'),
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  await prisma.volunteerApplication.create({
    data: { memberId: user.id, ...parsed.data },
  });
  await recordAudit({
    actorId: user.id,
    actorRole: user.role,
    action: 'VOLUNTEER_APPLIED',
    targetType: 'VolunteerApplication',
    targetId: user.id,
    details: { committee: parsed.data.committee },
  });
  revalidatePath('/volunteer');
  return { ok: true, message: 'تم إرسال طلب التطوع. سيتم التواصل معك.' };
}

export async function reviewVolunteerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('volunteers:review');
  const parsed = reviewSchema.safeParse({
    decision: formData.get('decision'),
    reason: formData.get('reason') ?? '',
  });
  if (!parsed.success) return { ok: false, message: ui.errors.invalidInput };

  const id = String(formData.get('applicationId') ?? '');
  const application = await prisma.volunteerApplication.findUnique({ where: { id } });
  if (!application) return { ok: false, message: 'الطلب غير موجود.' };

  await prisma.$transaction(async (tx) => {
    await tx.volunteerApplication.update({
      where: { id },
      data: { status: parsed.data.decision, reviewedById: admin.id },
    });
    await tx.notification.create({
      data: {
        memberId: application.memberId,
        title: parsed.data.decision === 'APPROVED' ? 'تم اعتماد طلب التطوع' : 'تحديث على طلب التطوع',
        body:
          parsed.data.decision === 'APPROVED'
            ? 'تم اعتماد طلب تطوعك، وسيتم التواصل معك.'
            : `لم يُعتمد طلب التطوع. ${parsed.data.reason ?? ''}`.trim(),
      },
    });
  });

  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: parsed.data.decision === 'APPROVED' ? 'VOLUNTEER_APPROVED' : 'VOLUNTEER_REJECTED',
    targetType: 'VolunteerApplication',
    targetId: id,
    details: { reason: parsed.data.reason ?? null },
  });

  revalidatePath('/admin/volunteers');
  return { ok: true, message: 'تم تحديث الطلب.' };
}

export async function contactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const meta = requestMeta(await headers());
  const limit = await rateLimit(`contact:${meta.ip ?? 'unknown'}`, 5, 3600);
  if (!limit.ok) return { ok: false, message: ui.errors.rateLimited };

  const parsed = contactSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    subject: formData.get('subject'),
    message: formData.get('message'),
    honeypot: formData.get('website') ?? '',
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }
  if (parsed.data.honeypot) return { ok: true, message: 'تم إرسال رسالتك.' };

  const delivered = await sendContactMessage(parsed.data);
  if (!delivered) return { ok: false, message: 'تعذّر إرسال الرسالة حالياً. يرجى المحاولة لاحقاً.' };
  return { ok: true, message: 'تم إرسال رسالتك. سنتواصل معك في أقرب وقت.' };
}
