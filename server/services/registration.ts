export type RegistrationIdentity = {
  email: string;
  phone: string;
};

export type ExistingRegistration = RegistrationIdentity & {
  accountStatus: string;
};

/**
 * A retry is safe to resume only when both unique identifiers belong to the
 * same account and that account is still waiting for email verification.
 */
export function isRetryOfPendingRegistration(
  existing: ExistingRegistration,
  input: RegistrationIdentity,
): boolean {
  return (
    existing.accountStatus === 'PENDING_EMAIL_VERIFICATION' &&
    existing.email === input.email &&
    existing.phone === input.phone
  );
}

/** A recorded email proof, independent of the current account state. */
export function hasVerifiedEmail(emailVerified: Date | null): boolean {
  return emailVerified instanceof Date;
}

/** Authentication requires both the active state and a recorded email proof. */
export function isEmailVerifiedAccount(
  accountStatus: string,
  emailVerified: Date | null,
): boolean {
  return accountStatus === 'ACTIVE' && hasVerifiedEmail(emailVerified);
}

export type LoginCandidate = {
  accountStatus: string;
  emailVerified: Date | null;
  lockedUntil: Date | null;
};

export type LoginBlock = 'locked' | 'unverified' | 'suspended';

/**
 * Single source of truth for "may this account start a session?". Both the
 * NextAuth credentials provider and the login server action use it so the two
 * paths can never drift apart.
 */
export function loginBlockReason(member: LoginCandidate, now = new Date()): LoginBlock | null {
  if (member.lockedUntil && member.lockedUntil > now) return 'locked';
  if (isEmailVerifiedAccount(member.accountStatus, member.emailVerified)) return null;
  return member.accountStatus === 'SUSPENDED' || member.accountStatus === 'DELETION_REQUESTED'
    ? 'suspended'
    : 'unverified';
}

/** Every account that enabled a second factor must present a code, not only admins. */
export function requiresSecondFactor(member: { twoFactorEnabled: boolean }): boolean {
  return member.twoFactorEnabled;
}
