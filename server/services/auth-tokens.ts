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
  const token = await prisma.emailToken.findUnique({
    where: { tokenHash: sha256(Buffer.from(raw)) },
  });
  if (!token || token.type !== type || token.usedAt || token.expiresAt.getTime() < Date.now()) return null;

  await prisma.emailToken.update({ where: { id: token.id }, data: { usedAt: new Date() } });
  return token.memberId;
}
