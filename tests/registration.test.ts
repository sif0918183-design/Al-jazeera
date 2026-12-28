import { describe, expect, it } from 'vitest';
import { isEmailVerifiedAccount, isRetryOfPendingRegistration } from '@/server/services/registration';

const input = { email: 'member@example.com', phone: '+249912345678' };

describe('isRetryOfPendingRegistration', () => {
  it('recognizes a retry for the same unverified account', () => {
    expect(
      isRetryOfPendingRegistration(
        { ...input, accountStatus: 'PENDING_EMAIL_VERIFICATION' },
        input,
      ),
    ).toBe(true);
  });

  it('does not resume an account after email verification', () => {
    expect(
      isRetryOfPendingRegistration({ ...input, accountStatus: 'ACTIVE' }, input),
    ).toBe(false);
  });

  it('does not resume when only one identifier matches', () => {
    expect(
      isRetryOfPendingRegistration(
        { ...input, accountStatus: 'PENDING_EMAIL_VERIFICATION', phone: '+249911111111' },
        input,
      ),
    ).toBe(false);
    expect(
      isRetryOfPendingRegistration(
        { ...input, accountStatus: 'PENDING_EMAIL_VERIFICATION', email: 'other@example.com' },
        input,
      ),
    ).toBe(false);
  });
});

describe('isEmailVerifiedAccount', () => {
  it('rejects a pending account even when a timestamp is present', () => {
    expect(isEmailVerifiedAccount('PENDING_EMAIL_VERIFICATION', new Date())).toBe(false);
  });

  it('rejects an active account with no verified-email timestamp', () => {
    expect(isEmailVerifiedAccount('ACTIVE', null)).toBe(false);
  });

  it('accepts only active accounts with a verified-email timestamp', () => {
    expect(isEmailVerifiedAccount('ACTIVE', new Date())).toBe(true);
    expect(isEmailVerifiedAccount('SUSPENDED', new Date())).toBe(false);
  });
});
