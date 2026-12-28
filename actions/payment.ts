'use server';

import { revalidatePath } from 'next/cache';
import type { Tier } from '@prisma/client';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { rateLimit } from '@/lib/rate-limit';
import { cardPaymentRequestSchema, paymentRequestSchema } from '@/lib/validation';

import { ui } from '@/lib/i18n/ar';
import { createPaymentRequest, ServiceError } from '@/server/services/payment';
import { serviceErrorMessage } from '@/lib/error-messages';
import { isStorageUnavailable } from '@/lib/storage';
import type { ActionState } from './types';

export async function submitPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: ui.errors.unauthorized };

  const limit = await rateLimit(`payment:${user.id}`, 5, 3600);
  if (!limit.ok) return { ok: false, message: ui.errors.rateLimited };

  const purpose = formData.get('purpose') === 'CARD' ? 'CARD' : 'MEMBERSHIP';
  const paymentFields = {
    transferAmount: formData.get('transferAmount'),
    transferDate: formData.get('transferDate'),
    referenceNo: formData.get('referenceNo') ?? '',
    memberNote: formData.get('memberNote') ?? '',
  };
  const parsed = purpose === 'CARD'
    ? cardPaymentRequestSchema.safeParse(paymentFields)
    : paymentRequestSchema.safeParse({ ...paymentFields, tier: formData.get('tier') });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const receipt = formData.get('receipt');
  if (!(receipt instanceof File) || receipt.size === 0) {
    return { ok: false, message: 'صورة إشعار التحويل مطلوبة.', errors: { receipt: ['الملف مطلوب'] } };
  }

  const member = await prisma.member.findUnique({
    where: { id: user.id },
    select: { fullName: true, email: true, tier: true },
  });
  if (!member) return { ok: false, message: ui.errors.unauthorized };

  try {
    await createPaymentRequest({
      memberId: user.id,
      memberName: member.fullName,
      memberEmail: member.email,
      data: { ...parsed.data, tier: purpose === 'CARD' ? member.tier : (String(formData.get('tier')) as Tier) },
      purpose,
      receipt,
    });
  } catch (error) {
    if (error instanceof ServiceError) return { ok: false, message: serviceErrorMessage(error.code) };
    if (isStorageUnavailable(error)) return { ok: false, message: serviceErrorMessage('STORAGE_NOT_CONFIGURED') };
    throw error;
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/payment');
  redirect('/dashboard/payment?submitted=1');
}


