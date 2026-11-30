'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { rateLimit } from '@/lib/rate-limit';
import { identitySchema } from '@/lib/validation';
import { ui } from '@/lib/i18n/ar';
import { ServiceError } from '@/server/services/payment';
import { submitIdentity } from '@/server/services/identity';
import { serviceErrorMessage } from '@/lib/error-messages';
import { isStorageUnavailable } from '@/lib/storage';
import type { ActionState } from './types';

export async function submitIdentityAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: ui.errors.unauthorized };

  const limit = await rateLimit(`identity:${user.id}`, 5, 3600);
  if (!limit.ok) return { ok: false, message: ui.errors.rateLimited };

  const parsed = identitySchema.safeParse({
    idType: formData.get('idType'),
    fullNameOnId: formData.get('fullNameOnId'),
    consent: formData.get('consent') === 'on',
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const photo = formData.get('photo');
  const idDocument = formData.get('idDocument');
  if (!(photo instanceof File) || photo.size === 0) {
    return { ok: false, message: 'الصورة الشخصية مطلوبة.', errors: { photo: ['الملف مطلوب'] } };
  }
  if (!(idDocument instanceof File) || idDocument.size === 0) {
    return { ok: false, message: 'صورة إثبات الشخصية مطلوبة.', errors: { idDocument: ['الملف مطلوب'] } };
  }

  try {
    await submitIdentity({ memberId: user.id, data: parsed.data, photo, idDocument });
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, message: serviceErrorMessage(error.code) };
    if (isStorageUnavailable(error)) return { ok: false, message: serviceErrorMessage('STORAGE_NOT_CONFIGURED') };
    throw error;
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/identity');
  redirect('/dashboard/identity?submitted=1');
}
