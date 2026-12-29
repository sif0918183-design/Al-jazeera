import type { EmailTokenType } from '@prisma/client';
import { prisma } from '@/lib/db';
import { randomToken, sha256 } from '@/lib/crypto';
import { hasVerifiedEmail } from './registration';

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
 * Issue a short-lived, single-use email verification link. Only its hash is
 * stored. Older links stay valid until one of them is used, so a failed email
 * delivery never kills the link the member already has.
 */
export async function issueEmailVerificationToken(memberId: string): Promise<string> {
  const raw = randomToken(32);
  await prisma.emailToken.create({
    data: {
      memberId,
      type: 'EMAIL_VERIFY',
      tokenHash: sha256(Buffer.from(raw)),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  return raw;
}

export type EmailTokenInspection = {
  memberId: string;
  expiresAt: Date;
  alreadyVerified: boolean;
};

/**
 * Reads a verification link without consuming it. The confirmation page uses
 * this so an email client that prefetches links cannot activate an account on
 * its own; only the explicit confirm action consumes the token.
 */
export async function inspectEmailToken(raw: string): Promise<EmailTokenInspection | null> {
  if (!raw || raw.length < 20) return null;
  const token = await prisma.emailToken.findUnique({
    where: { tokenHash: sha256(Buffer.from(raw)) },
    select: {
      memberId: true,
      type: true,
      usedAt: true,
      expiresAt: true,
      member: { select: { accountStatus: true, emailVerified: true } },
    },
  });
  if (!token || token.type !== 'EMAIL_VERIFY') return null;
  if (token.usedAt) {
    const verified = token.member.accountStatus === 'ACTIVE' && hasVerifiedEmail(token.member.emailVerified);
    return verified ? { memberId: token.memberId, expiresAt: token.expiresAt, alreadyVerified: true } : null;
  }
  if (token.expiresAt <= new Date()) return null;
  return { memberId: token.memberId, expiresAt: token.expiresAt, alreadyVerified: false };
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
      },
      data: { emailVerified: now, accountStatus: 'ACTIVE', failedLogins: 0, lockedUntil: null },
    });
    if (activated.count !== 1) return null;

    // One confirmed link is enough; retire every other pending link for this member.
    await tx.emailToken.updateMany({
      where: { memberId: token.memberId, type: 'EMAIL_VERIFY', usedAt: null },
      data: { usedAt: now },
    });

    await tx.notification.create({
      data: {
        memberId: token.memberId,
        title: 'تم تفعيل عضويتك',
        body: 'تم تأكيد بريدك الإلكتروني وتفعيل العضوية الأساسية. يمكنك الآن ترقية عضويتك.',
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: token.memberId,
        actorRole: 'MEMBER',
        action: 'EMAIL_VERIFIED',
        targetType: 'Member',
        targetId: token.memberId,
        details: {},
      },
    });

    return token.memberId;
  });
}
