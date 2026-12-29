'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';
import { rateLimit } from '@/lib/rate-limit';
import { encryptString } from '@/lib/crypto';
import { ensureDeviceId, hashDeviceId, hashIp } from '@/lib/brigade-device';
import { brigadeRegistrationSchema } from '@/lib/validation';
import { BRIGADE_MAX_SUBMISSIONS } from '@/server/services/brigade';
import { requestMeta } from '@/lib/audit';
import { ui } from '@/lib/i18n/ar';
import type { ActionState } from './types';

class BrigadeLimitError extends Error {}

function newReference(): string {
  return `BRG-${new Date().getUTCFullYear()}-${randomBytes(8).toString('hex').toUpperCase()}`;
}

export async function submitBrigadeRegistrationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!flags.database) {
    return { ok: false, message: 'خدمة التسجيل غير متاحة حالياً. يرجى المحاولة لاحقاً.' };
  }
  if (!flags.encryption) {
    console.error('[brigade] FILE_ENCRYPTION_KEY is not configured; refusing to store PII');
    return { ok: false, message: 'تعذّر تجهيز التخزين الآمن حالياً. يرجى التواصل مع إدارة الموقع.' };
  }

  const meta = requestMeta(await headers());
  const limit = await rateLimit(`brigade:${meta.ip ?? 'unknown'}`, 10, 3600);
  if (!limit.ok) {
    return {
      ok: false,
      message: limit.reason === 'unavailable' ? ui.errors.rateLimitUnavailable : ui.errors.rateLimited,
    };
  }

  const parsed = brigadeRegistrationSchema.safeParse({
    fullName: formData.get('fullName'),
    gender: formData.get('gender'),
    maritalStatus: formData.get('maritalStatus'),
    birthDate: formData.get('birthDate'),
    birthPlace: formData.get('birthPlace'),
    originCity: formData.get('originCity'),
    currentCity: formData.get('currentCity'),
    currentResidence: formData.get('currentResidence'),
    education: formData.get('education'),
    major: formData.get('major'),
    job: formData.get('job'),
    training: formData.get('training'),
    bloodType: formData.get('bloodType'),
    chronicDiseases: formData.get('chronicDiseases'),
    phone: formData.get('phone'),
    whatsapp: formData.get('whatsapp'),
    consent: formData.get('consent') === 'on' || formData.get('consent') === 'true',
    website: formData.get('website') ?? '',
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: ui.errors.invalidInput,
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  if (parsed.data.website) {
    return { ok: true, message: 'تم إرسال الاستمارة.' };
  }

  const deviceId = await ensureDeviceId().catch(() => null);
  if (!deviceId) {
    return { ok: false, message: 'تعذّر التحقق من هذا الجهاز. يرجى المحاولة لاحقاً.' };
  }

  const deviceHash = hashDeviceId(deviceId);
  const consentAt = new Date();
  const reference = newReference();
  const { website: _website, ...safe } = parsed.data;
  const payload = {
    ...safe,
    birthDate: safe.birthDate.toISOString().slice(0, 10),
    consentAt: consentAt.toISOString(),
    version: 1,
    source: 'brigade-page',
  };

  let encrypted: string;
  try {
    encrypted = encryptString(JSON.stringify(payload));
  } catch (error) {
    console.error('[brigade] encryption failed', error instanceof Error ? error.name : 'unknown');
    return { ok: false, message: 'تعذّر تجهيز التخزين الآمن حالياً. يرجى التواصل مع إدارة الموقع.' };
  }

  try {
    const remaining = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`
          INSERT INTO "BrigadeDevice" ("deviceHash", "submissions", "createdAt", "updatedAt")
          VALUES (${deviceHash}, 0, NOW(), NOW())
          ON CONFLICT ("deviceHash") DO NOTHING
        `;

        const claimed = await tx.brigadeDevice.updateMany({
          where: { deviceHash, submissions: { lt: BRIGADE_MAX_SUBMISSIONS } },
          data: { submissions: { increment: 1 } },
        });
        if (claimed.count !== 1) throw new BrigadeLimitError();

        await tx.brigadeRegistration.create({
          data: {
            reference,
            payload: encrypted,
            deviceHash,
            ipHash: meta.ip ? hashIp(meta.ip) : null,
            userAgent: meta.userAgent ? meta.userAgent.slice(0, 255) : null,
            consentAt,
          },
        });

        const device = await tx.brigadeDevice.findUnique({
          where: { deviceHash },
          select: { submissions: true },
        });
        return Math.max(0, BRIGADE_MAX_SUBMISSIONS - (device?.submissions ?? BRIGADE_MAX_SUBMISSIONS));
      },
      { maxWait: 5_000, timeout: 10_000 },
    );

    revalidatePath('/brigade');
    return {
      ok: true,
      message: 'تم تسجيل الاستمارة بنجاح.',
      data: { reference, createdAt: consentAt.toISOString(), remaining },
    };
  } catch (error) {
    if (error instanceof BrigadeLimitError) {
      return {
        ok: false,
        message: `بلغت الحد الأقصى (${BRIGADE_MAX_SUBMISSIONS} تسجيلات) لهذا الجهاز.`,
      };
    }
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : 'unknown';
    console.error('[brigade] submission failed', code);
    return { ok: false, message: 'تعذّر حفظ الاستمارة حالياً. يرجى المحاولة بعد قليل.' };
  }
}
