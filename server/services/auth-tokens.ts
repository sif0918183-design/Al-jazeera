import type { EmailTokenType } from '@prisma/client';
import { prisma } from '@/lib/db';
import { randomToken, sha256 } from '@/lib/crypto';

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
    if (!token || token.type !== 'EMAIL_VERIFY' || token.usedAt || token.expiresAt <= now) return null;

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
