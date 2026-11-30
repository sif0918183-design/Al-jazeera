'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { recordAudit } from '@/lib/audit';
import { profileSchema } from '@/lib/validation';
import { ui } from '@/lib/i18n/ar';
import { purgeIdentityFiles } from '@/server/services/identity';
import { sanitizeUpload } from '@/lib/files';
import { encryptBuffer } from '@/lib/crypto';
import { flags } from '@/lib/env';
import { rateLimit } from '@/lib/rate-limit';
import { serviceErrorMessage } from '@/lib/error-messages';
import { STORAGE_FOLDERS, buildStorageKey, isStorageUnavailable, putObject } from '@/lib/storage';
import { recordStoredFile, retirePreviousFiles } from '@/server/services/files';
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

export async function uploadPhotoAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: ui.errors.unauthorized };

  const limit = await rateLimit(`photo:${user.id}`, 6, 3600);
  if (!limit.ok) return { ok: false, message: ui.errors.rateLimited };

  const file = formData.get('photo');
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: 'اختر صورة شخصية أولاً.' };

  let upload;
  try {
    upload = await sanitizeUpload(file);
  } catch (error) {
    return { ok: false, message: serviceErrorMessage((error as Error).message) };
  }
  if (upload.contentType === 'application/pdf') return { ok: false, message: 'الصورة الشخصية يجب أن تكون صورة لا ملف PDF.' };
  if (!flags.encryption) return { ok: false, message: 'خدمة تشفير الملفات غير مهيأة.' };

  const key = buildStorageKey(STORAGE_FOLDERS.profilePhotos, upload.extension);
  try {
    await putObject(key, encryptBuffer(upload.buffer), upload.contentType);
  } catch (error) {
    if (isStorageUnavailable(error)) return { ok: false, message: serviceErrorMessage('STORAGE_NOT_CONFIGURED') };
    throw error;
  }

  await prisma.$transaction(async (tx) => {
    await retirePreviousFiles(tx, { memberId: user.id, fileType: 'PROFILE_PHOTO' });
    await recordStoredFile(tx, {
      memberId: user.id,
      fileType: 'PROFILE_PHOTO',
      fileName: file.name,
      fileKey: key,
      fileSize: upload.buffer.length,
      mimeType: upload.contentType,
    });
  });

  await recordAudit({
    actorId: user.id,
    actorRole: user.role,
    action: 'PROFILE_PHOTO_UPLOADED',
    targetType: 'StoredFile',
    targetId: key,
    details: { size: upload.buffer.length, mimeType: upload.contentType },
  });

  revalidatePath('/dashboard/profile');
  return { ok: true, message: 'تم تحديث صورتك الشخصية.' };
}
