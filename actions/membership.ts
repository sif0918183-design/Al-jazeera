'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { recordAudit } from '@/lib/audit';
import { profileSchema } from '@/lib/validation';
import { ui } from '@/lib/i18n/ar';
import { purgeIdentityFiles } from '@/server/services/identity';
import type { ActionState } from './types';

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: ui.errors.unauthorized };

  const interests = formData.getAll('interests').filter((value): value is string => typeof value === 'string');
  const parsed = profileSchema.safeParse({
    fullName: formData.get('fullName'),
    phone: formData.get('phone'),
    profession: formData.get('profession'),
    currentState: formData.get('currentState'),
    interests,
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const duplicate = await prisma.member.findFirst({
    where: { phone: parsed.data.phone, NOT: { id: user.id } },
    select: { id: true },
  });
  if (duplicate) return { ok: false, message: 'رقم الهاتف مستخدم بحساب آخر.' };

  await prisma.member.update({ where: { id: user.id }, data: parsed.data });
  await recordAudit({
    actorId: user.id,
    actorRole: user.role,
    action: 'PROFILE_UPDATED',
    targetType: 'Member',
    targetId: user.id,
    details: {},
  });
  revalidatePath('/dashboard/profile');
  return { ok: true, message: 'تم حفظ بياناتك.' };
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await prisma.notification.updateMany({ where: { memberId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath('/dashboard/notifications');
}

export async function requestDeletionAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await prisma.member.update({ where: { id: user.id }, data: { accountStatus: 'DELETION_REQUESTED' } });
  await purgeIdentityFiles(user.id);
  await recordAudit({
    actorId: user.id,
    actorRole: user.role,
    action: 'DELETION_REQUESTED',
    targetType: 'Member',
    targetId: user.id,
    details: {},
  });
  revalidatePath('/dashboard/privacy');
  redirect('/dashboard/privacy?requested=1');
}
