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

/** Authentication requires both the active state and a recorded email proof. */
export function isEmailVerifiedAccount(
  accountStatus: string,
  emailVerified: Date | null,
): boolean {
  return accountStatus === 'ACTIVE' && emailVerified instanceof Date;
}
