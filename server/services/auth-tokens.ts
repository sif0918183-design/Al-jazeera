import type { EmailTokenType } from '@prisma/client';
import { randomInt } from 'node:crypto';
import { prisma } from '@/lib/db';
import { hmac, randomToken, sha256 } from '@/lib/crypto';
import { env } from '@/lib/env';

export async function issueEmailToken(
  memberId: string,
  type: EmailTokenType,
  ttlMs: number,
): Promise<string> {
  const raw = randomToken(32);
  await prisma.emailToken.create({
    data: {
      memberId,
      type,
      tokenHash: sha256(Buffer.from(raw)),
      expiresAt: new Date(Date.now() + ttlMs),
    },
  });
  return raw;
}

/**
 * Issue a short-lived, single-use email verification link. Only its hash is stored,
 * and all previous unused verification tokens for this member are invalidated.
 */
export async function issueEmailVerificationToken(memberId: string): Promise<string> {
  const raw = randomToken(32);
  const now = new Date();
  await prisma.$transaction([
    prisma.emailToken.updateMany({
      where: { memberId, type: 'EMAIL_VERIFY', usedAt: null },
      data: { usedAt: now },
    }),
    prisma.emailToken.create({
      data: {
        memberId,
        type: 'EMAIL_VERIFY',
        tokenHash: sha256(Buffer.from(raw)),
        expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
      },
    }),
  ]);
  return raw;
}

export async function issueEmailVerificationCode(memberId: string): Promise<string> {
  const code = String(randomInt(100000, 1000000));
  const tokenHash = 'CODE:' + hmac(memberId + ':' + code, env.authSecret);
  const now = new Date();

  await prisma.$transaction([
    prisma.emailToken.updateMany({
      where: { memberId, type: 'EMAIL_VERIFY', usedAt: null, tokenHash: { startsWith: 'CODE:' } },
      data: { usedAt: now },
    }),
    prisma.emailToken.create({
      data: {
        memberId,
        type: 'EMAIL_VERIFY',
        tokenHash,
        expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
      },
    }),
  ]);
  return code;
}

export async function verifyEmailCode(email: string, code: string): Promise<string | null> {
  if (!/^\d{6}$/.test(code)) return null;
  const member = await prisma.member.findUnique({ where: { email }, select: { id: true } });
  if (!member) return null;

  const tokenHash = 'CODE:' + hmac(member.id + ':' + code, env.authSecret);
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const token = await tx.emailToken.findUnique({ where: { tokenHash } });
    if (!token || token.memberId !== member.id || token.type !== 'EMAIL_VERIFY' || token.usedAt || token.expiresAt <= now) return null;

    const claimed = await tx.emailToken.updateMany({
      where: { id: token.id, type: 'EMAIL_VERIFY', usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return null;

    const activated = await tx.member.updateMany({
      where: { id: member.id, accountStatus: { in: ['PENDING_EMAIL_VERIFICATION', 'ACTIVE'] }, emailVerified: null },
      data: { emailVerified: now, accountStatus: 'ACTIVE' },
    });
    if (activated.count !== 1) return null;

    await tx.notification.create({
      data: {
        memberId: member.id,
        title: 'تم تفعيل عضويتك',
        body: 'تم تأكيد بريدك الإلكتروني وتفعيل العضوية الأساسية. يمكنك الآن تسجيل الدخول ومتابعة عضويتك.',
      },
    });
    return member.id;
  });
}

export async function consumeEmailToken(raw: string, type: EmailTokenType): Promise<string | null> {
  if (!raw || raw.length < 20) return null;
  const tokenHash = sha256(Buffer.from(raw));
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const token = await tx.emailToken.findUnique({ where: { tokenHash } });
    if (!token || token.type !== type || token.usedAt || token.expiresAt <= now) return null;

    // Conditional claim makes a token single-use even when two requests race.
    const claimed = await tx.emailToken.updateMany({
      where: { id: token.id, type, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return null;
    return token.memberId;
  });
}

/**
 * Consume a valid verification token and activate its pending member in one
 * transaction. A token can never activate an already-active or unrelated user.
 */
export async function verifyEmailToken(raw: string): Promise<string | null> {
  if (!raw || raw.length < 20) return null;
  const tokenHash = sha256(Buffer.from(raw));
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const token = await tx.emailToken.findUnique({ where: { tokenHash } });
    if (!token || token.type !== 'EMAIL_VERIFY') return null;
    if (token.usedAt) {
      const alreadyVerified = await tx.member.findUnique({
        where: { id: token.memberId },
        select: { id: true, accountStatus: true, emailVerified: true },
      });
      return alreadyVerified?.accountStatus === 'ACTIVE' && alreadyVerified.emailVerified
        ? alreadyVerified.id
        : null;
    }
    if (token.expiresAt <= now) return null;

    const claimed = await tx.emailToken.updateMany({
      where: { id: token.id, type: 'EMAIL_VERIFY', usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return null;

    const activated = await tx.member.updateMany({
      where: {
        id: token.memberId,
        accountStatus: { in: ['PENDING_EMAIL_VERIFICATION', 'ACTIVE'] },
        emailVerified: null,
      },
      data: { emailVerified: now, accountStatus: 'ACTIVE' },
    });
    if (activated.count !== 1) return null;

    await tx.notification.create({
      data: {
        memberId: token.memberId,
        title: 'تم تفعيل عضويتك',
        body: 'تم تأكيد بريدك الإلكتروني وتفعيل العضوية الأساسية. يمكنك الآن ترقية عضويتك.',
      },
    });

    return token.memberId;
  });
}
