'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { AuthError } from 'next-auth';
import { Prisma } from '@prisma/client';
import { hash, verify } from '@node-rs/argon2';
import { authenticator } from 'otplib';
import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';
import { signIn, signOut } from '@/lib/auth';
import { getCurrentUser } from '@/lib/session';
import { recordAudit, requestMeta } from '@/lib/audit';
import { rateLimit } from '@/lib/rate-limit';
import { consumeEmailToken, issueEmailToken, issueEmailVerificationToken, verifyEmailToken } from '@/server/services/auth-tokens';
import { nextMembershipNumber } from '@/server/services/membership';
import { sendPasswordResetEmail, sendVerificationEmail } from '@/server/services/email';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, twoFactorTokenSchema } from '@/lib/validation';
import { ui } from '@/lib/i18n/ar';
import { decryptString, encryptString } from '@/lib/crypto';
import { safeRedirectPath } from '@/lib/safe-redirect';
import {
  isEmailVerifiedAccount,
  isRetryOfPendingRegistration,
  loginBlockReason,
  requiresSecondFactor,
} from '@/server/services/registration';
import { recordFailedLogin, verifyDummyPassword } from '@/server/services/login';
import type { ActionState } from './types';

const ARGON_OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

function rateLimitMessage(result: { reason?: 'limited' | 'unavailable' }): string {
  return result.reason === 'unavailable' ? ui.errors.rateLimitUnavailable : ui.errors.rateLimited;
}

authenticator.options = { window: 1 };

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!flags.database) return { ok: false, message: ui.errors.dbUnavailable };

  const meta = requestMeta(await headers());
  const limit = await rateLimit(`register:${meta.ip ?? 'unknown'}`, 5, 3600);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit) };

  const interests = formData.getAll('interests').filter((value): value is string => typeof value === 'string');
  const parsed = registerSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
    nationality: formData.get('nationality'),
    birthDate: formData.get('birthDate'),
    currentState: formData.get('currentState'),
    originState: formData.get('originState'),
    profession: formData.get('profession'),
    interests,
    consent: formData.get('consent') === 'on',
  });

  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;
  const existing = await prisma.member.findFirst({
    where: { OR: [{ email: data.email }, { phone: data.phone }] },
    select: { id: true, email: true, phone: true, accountStatus: true },
  });

  // A repeated submit must resume the existing unverified account instead of
  // reporting it as a conflicting registration.
  if (existing) {
    if (isRetryOfPendingRegistration(existing, data)) {
      const token = await issueEmailVerificationToken(existing.id);
      const delivered = await sendVerificationEmail(existing.email, data.fullName, token);
      if (!delivered) {
        return {
          ok: false,
          message: 'حسابك موجود ولم يُفعّل بعد، لكن تعذّر إرسال رابط التحقق. حاول إعادة الإرسال لاحقاً.',
        };
      }
      redirect('/verify-email?sent=1&resent=1');
    }

    return {
      ok: false,
      message: 'يوجد حساب مسجّل بهذا البريد أو رقم الهاتف.',
      errors: existing.email === data.email ? { email: ['البريد مستخدم مسبقاً'] } : { phone: ['الهاتف مستخدم مسبقاً'] },
    };
  }

  const passwordHash = await hash(data.password, ARGON_OPTIONS);

  let member;
  try {
    member = await prisma.$transaction(async (tx) => {
      const membershipNo = await nextMembershipNumber(tx);
      return tx.member.create({
        data: {
          membershipNo,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          passwordHash,
          nationality: data.nationality,
          birthDate: data.birthDate,
          currentState: data.currentState,
          originState: data.originState,
          profession: data.profession,
          interests: data.interests,
          consentAt: new Date(),
          accountStatus: 'PENDING_EMAIL_VERIFICATION',
          tier: 'SUPPORTER',
        },
      });
    });
  } catch (error) {
    // Two simultaneous requests can both pass the preflight lookup. Recover
    // only when the unique conflict is actually this email/phone pair.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const raced = await prisma.member.findFirst({
        where: { OR: [{ email: data.email }, { phone: data.phone }] },
        select: { id: true, email: true, phone: true, accountStatus: true },
      });
      if (raced && isRetryOfPendingRegistration(raced, data)) {
        const token = await issueEmailVerificationToken(raced.id);
        const delivered = await sendVerificationEmail(raced.email, data.fullName, token);
        if (!delivered) {
          return {
            ok: false,
            message: 'حسابك موجود ولم يُفعّل بعد، لكن تعذّر إرسال رابط التحقق. حاول إعادة الإرسال لاحقاً.',
          };
        }
        redirect('/verify-email?sent=1&resent=1');
      }
      if (raced) {
        return {
          ok: false,
          message: 'يوجد حساب مسجّل بهذا البريد أو رقم الهاتف.',
          errors: raced.email === data.email ? { email: ['البريد مستخدم مسبقاً'] } : { phone: ['الهاتف مستخدم مسبقاً'] },
        };
      }
    }
    throw error;
  }

  const token = await issueEmailVerificationToken(member.id);
  const verificationEmailSent = await sendVerificationEmail(member.email, member.fullName, token);
  await recordAudit({
    actorId: member.id,
    actorRole: 'MEMBER',
    action: 'MEMBER_REGISTERED',
    targetType: 'Member',
    targetId: member.id,
    details: { membershipNo: member.membershipNo },
    ...meta,
  });

  if (!verificationEmailSent) {
    return { ok: false, message: 'تم إنشاء الحساب، لكن تعذّر إرسال رابط التحقق حالياً. تحقق من إعداد خدمة البريد ثم أعد طلب الإرسال.' };
  }

  redirect('/verify-email?sent=1');
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!flags.database) return { ok: false, message: ui.errors.dbUnavailable };

  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    token: formData.get('token') ?? '',
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const meta = requestMeta(await headers());
  const actionLimit = await rateLimit(`login-action:${meta.ip ?? 'unknown'}:${email}`, 10, 300);
  if (!actionLimit.ok) return { ok: false, message: rateLimitMessage(actionLimit) };

  const member = await prisma.member.findUnique({ where: { email } });
  if (!member) {
    await verifyDummyPassword(parsed.data.password);
    return { ok: false, message: ui.errors.invalidCredentials };
  }

  const block = loginBlockReason(member);
  if (block === 'locked') return { ok: false, message: ui.errors.accountLocked };
  if (block === 'suspended') return { ok: false, message: ui.errors.accountSuspended };
  if (block === 'unverified') {
    const passwordValid = await verify(member.passwordHash, parsed.data.password).catch(() => false);
    if (!passwordValid) {
      await recordFailedLogin(member.id);
      return { ok: false, message: ui.errors.invalidCredentials };
    }
    return {
      ok: false,
      message: ui.auth.unverifiedEmail,
      errors: { email: ['البريد الإلكتروني غير مؤكد'] },
    };
  }

  const secondFactorRequired = requiresSecondFactor(member);
  if (secondFactorRequired) {
    if (!member.twoFactorSecret) {
      return { ok: false, message: ui.errors.twoFactorUnavailable };
    }
    const passwordValid = await verify(member.passwordHash, parsed.data.password).catch(() => false);
    if (!passwordValid) {
      await recordFailedLogin(member.id);
      return { ok: false, message: ui.errors.invalidCredentials, requiresTwoFactor: true };
    }
    if (!parsed.data.token) {
      return {
        ok: false,
        message: ui.auth.twoFactorPrompt,
        requiresTwoFactor: true,
        secondFactorPrompt: true,
      };
    }
    const tokenCheck = twoFactorTokenSchema.safeParse(parsed.data.token);
    if (!tokenCheck.success) {
      return {
        ok: false,
        message: ui.errors.twoFactorInvalid,
        errors: { token: [tokenCheck.error.issues[0]?.message ?? 'رمز التحقق يجب أن يكون 6 أرقام'] },
        requiresTwoFactor: true,
      };
    }
  }

  const destination = safeRedirectPath(formData.get('next'));
  let callbackUrl: string | undefined;
  try {
    callbackUrl = await signIn('credentials', {
      email,
      password: parsed.data.password,
      token: parsed.data.token ?? '',
      redirect: false,
      redirectTo: destination,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false,
        message: secondFactorRequired ? ui.errors.twoFactorInvalid : ui.errors.invalidCredentials,
        requiresTwoFactor: secondFactorRequired || undefined,
      };
    }
    throw error;
  }

  if (typeof callbackUrl === 'string') {
    const result = new URL(callbackUrl, 'http://localhost');
    const failed =
      (result.pathname === '/login' && result.searchParams.has('error')) ||
      result.pathname.startsWith('/api/auth/callback/');
    if (failed) {
      return {
        ok: false,
        message: secondFactorRequired ? ui.errors.twoFactorInvalid : ui.errors.invalidCredentials,
        requiresTwoFactor: secondFactorRequired || undefined,
      };
    }
  }

  redirect(destination);
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: '/' });
}

export async function requestPasswordResetAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!flags.database) return { ok: false, message: ui.errors.dbUnavailable };
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const meta = requestMeta(await headers());
  const limit = await rateLimit(`reset:${meta.ip ?? 'unknown'}`, 5, 3600);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit) };

  const member = await prisma.member.findUnique({ where: { email: parsed.data.email } });
  if (member) {
    const token = await issueEmailToken(member.id, 'PASSWORD_RESET', 60 * 60 * 1000);
    await sendPasswordResetEmail(member.email, member.fullName, token);
  }
  return { ok: true, message: ui.auth.resetSent };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!flags.database) return { ok: false, message: ui.errors.dbUnavailable };
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get('token'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const memberId = await consumeEmailToken(parsed.data.token, 'PASSWORD_RESET');
  if (!memberId) return { ok: false, message: 'رابط إعادة التعيين غير صالح أو منتهي.' };

  const passwordHash = await hash(parsed.data.password, ARGON_OPTIONS);
  await prisma.$transaction([
    prisma.member.update({
      where: { id: memberId },
      data: { passwordHash, failedLogins: 0, lockedUntil: null },
    }),
    prisma.emailToken.updateMany({
      where: { memberId, type: 'PASSWORD_RESET', usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);
  await recordAudit({
    actorId: memberId,
    actorRole: 'MEMBER',
    action: 'PASSWORD_RESET',
    targetType: 'Member',
    targetId: memberId,
    details: {},
  });

  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { accountStatus: true, emailVerified: true },
  });
  const verified = member ? isEmailVerifiedAccount(member.accountStatus, member.emailVerified) : false;

  return {
    ok: true,
    message: verified
      ? 'تم تعيين كلمة المرور. يمكنك تسجيل الدخول الآن.'
      : 'تم تعيين كلمة المرور. أكّد بريدك الإلكتروني أولاً ثم سجّل الدخول.',
  };
}

export async function enableTwoFactorAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: ui.errors.unauthorized };
  const limit = await rateLimit(`enable-2fa:${user.id}`, 5, 300);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit) };

  const secret = String(formData.get('secret') ?? '');
  const code = String(formData.get('code') ?? '').trim();
  if (!secret || !/^\d{6}$/.test(code)) return { ok: false, message: 'أدخل رمزاً صحيحاً من 6 أرقام.' };
  if (!authenticator.check(code, secret)) return { ok: false, message: ui.errors.twoFactorInvalid };

  try {
    await prisma.member.update({
      where: { id: user.id },
      data: { twoFactorSecret: encryptString(secret), twoFactorEnabled: true },
    });
  } catch (error) {
    console.error('[auth] enabling two-factor failed', error);
    return { ok: false, message: 'تعذّر تفعيل المصادقة الثنائية حالياً. تأكد من تهيئة مفتاح التشفير على الخادم.' };
  }
  await recordAudit({
    actorId: user.id,
    actorRole: user.role,
    action: 'TWO_FACTOR_ENABLED',
    targetType: 'Member',
    targetId: user.id,
    details: {},
  });
  revalidatePath('/dashboard/security');
  redirect('/login?next=%2Fdashboard%2Fsecurity&twoFactor=enabled');
}

export async function disableTwoFactorAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: ui.errors.unauthorized };
  const limit = await rateLimit(`disable-2fa:${user.id}`, 5, 300);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit) };

  const password = String(formData.get('password') ?? '');
  const code = String(formData.get('code') ?? '').trim();
  if (!password || !/^\d{6}$/.test(code)) {
    return { ok: false, message: 'أدخل كلمة المرور الحالية ورمز المصادقة المكوّن من 6 أرقام.' };
  }

  const member = await prisma.member.findUnique({
    where: { id: user.id },
    select: { passwordHash: true, twoFactorSecret: true, twoFactorEnabled: true },
  });
  if (!member?.twoFactorEnabled || !member.twoFactorSecret) {
    return { ok: false, message: 'المصادقة الثنائية غير مفعّلة لهذا الحساب.' };
  }

  const passwordValid = await verify(member.passwordHash, password).catch(() => false);
  let storedSecret: string;
  try {
    storedSecret = decryptString(member.twoFactorSecret);
  } catch (error) {
    console.error('[auth] decrypting two-factor secret failed', error);
    return { ok: false, message: 'تعذّر قراءة إعداد المصادقة الثنائية. تواصل مع إدارة الموقع.' };
  }
  if (!passwordValid || !authenticator.check(code, storedSecret)) {
    return { ok: false, message: 'كلمة المرور أو رمز المصادقة غير صحيح.' };
  }

  await prisma.member.update({
    where: { id: user.id },
    data: { twoFactorEnabled: false, twoFactorSecret: null },
  });
  await recordAudit({
    actorId: user.id,
    actorRole: user.role,
    action: 'TWO_FACTOR_DISABLED',
    targetType: 'Member',
    targetId: user.id,
    details: {},
  });
  revalidatePath('/dashboard/security');
  redirect('/login?next=%2Fdashboard%2Fsecurity&twoFactor=disabled');
}

export async function confirmEmailAction(formData: FormData): Promise<void> {
  if (!flags.database) redirect('/verify-email?invalid=1');
  const token = String(formData.get('token') ?? '');
  let memberId: string | null = null;
  try {
    memberId = token ? await verifyEmailToken(token) : null;
  } catch (error) {
    console.error('[auth] email confirmation failed', error);
    redirect('/verify-email?error=1');
  }
  redirect(memberId ? '/verify-email?verified=1' : '/verify-email?invalid=1');
}

export async function resendVerificationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!flags.database) return { ok: false, message: ui.errors.dbUnavailable };
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }
  const meta = requestMeta(await headers());
  const limit = await rateLimit(`verify-resend:${meta.ip ?? 'unknown'}`, 5, 3600);
  if (!limit.ok) return { ok: false, message: rateLimitMessage(limit) };

  const member = await prisma.member.findUnique({ where: { email: parsed.data.email } });
  if (member && (member.accountStatus === 'PENDING_EMAIL_VERIFICATION' || (member.accountStatus === 'ACTIVE' && !member.emailVerified))) {
    const token = await issueEmailVerificationToken(member.id);
    const delivered = await sendVerificationEmail(member.email, member.fullName, token);
    if (!delivered) {
      console.error('[auth] verification-link resend failed');
      return { ok: false, message: 'تعذّر إرسال رابط التحقق حالياً. حاول لاحقاً أو تواصل مع إدارة الموقع.' };
    }
  }
  return { ok: true, message: 'إذا كان البريد بحاجة إلى تأكيد فسيصلك رابط جديد خلال دقائق.' };
}
