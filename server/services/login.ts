import { createHash } from 'node:crypto';
import { verify } from '@node-rs/argon2';
import { prisma } from '@/lib/db';

export const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

// Verified when the email does not exist so a missing account costs the same
// time as a wrong password and cannot be detected by response timing.
const DUMMY_HASH = '$argon2id$v=19$m=19456,t=2,p=1$wBh5ETn/Ba+47X4r+Esypw$XdpTlsQ2/hHTnWX4w11MfkijLiqi3xDW9NwKgadvksc';

export async function verifyDummyPassword(password: string): Promise<void> {
  await verify(DUMMY_HASH, password).catch(() => false);
}

/**
 * Atomically records a failed credential attempt and locks the account once the
 * threshold is reached. Kept in SQL so two concurrent attempts cannot overwrite
 * each other's counter. An expired lock starts a fresh attempt window.
 */
export async function recordFailedLogin(memberId: string): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "Member"
    SET "failedLogins" = CASE
          WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" <= NOW() THEN 1
          ELSE "failedLogins" + 1
        END,
        "lockedUntil" = CASE
          WHEN "lockedUntil" IS NOT NULL AND "lockedUntil" <= NOW() THEN NULL
          WHEN ("lockedUntil" IS NULL OR "lockedUntil" <= NOW())
               AND "failedLogins" + 1 >= ${MAX_FAILED_LOGINS}
          THEN NOW() + (${LOCK_MINUTES} * INTERVAL '1 minute')
          ELSE "lockedUntil"
        END,
        "updatedAt" = NOW()
    WHERE id = ${memberId}
  `;
}

/** Clears failed-attempt state after a successful sign-in. */
export async function clearFailedLogins(memberId: string): Promise<void> {
  await prisma.member.update({
    where: { id: memberId },
    data: { failedLogins: 0, lockedUntil: null },
    select: { id: true },
  });
}

export type SessionVersionInput = {
  passwordHash: string;
  accountStatus: string;
  emailVerified: Date | null;
  role: string;
  twoFactorEnabled: boolean;
};

/**
 * Stable fingerprint of the security-relevant account fields. Profile edits no
 * longer invalidate a live session, while password, role, status, verification,
 * or 2FA changes still do.
 */
export function sessionVersion(member: SessionVersionInput): number {
  const digest = createHash('sha256')
    .update(
      [
        member.passwordHash,
        member.accountStatus,
        member.role,
        member.twoFactorEnabled ? '1' : '0',
        member.emailVerified?.getTime() ?? 0,
      ].join('|'),
    )
    .digest();
  return digest.readUInt32BE(0);
}
