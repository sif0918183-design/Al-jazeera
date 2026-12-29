import { describe, expect, it } from 'vitest';
import {
  hasVerifiedEmail,
  isEmailVerifiedAccount,
  isRetryOfPendingRegistration,
  loginBlockReason,
  requiresSecondFactor,
} from '@/server/services/registration';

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

describe('hasVerifiedEmail', () => {
  it('treats a timestamp as proof even when the account is not active', () => {
    expect(hasVerifiedEmail(new Date())).toBe(true);
    expect(hasVerifiedEmail(null)).toBe(false);
  });
});

describe('loginBlockReason', () => {
  const now = new Date('2026-01-01T00:00:00Z');

  it('blocks a locked account before anything else', () => {
    expect(
      loginBlockReason(
        {
          accountStatus: 'ACTIVE',
          emailVerified: new Date('2025-01-01'),
          lockedUntil: new Date('2026-01-01T00:10:00Z'),
        },
        now,
      ),
    ).toBe('locked');
  });

  it('blocks accounts that never confirmed their email', () => {
    expect(
      loginBlockReason(
        { accountStatus: 'PENDING_EMAIL_VERIFICATION', emailVerified: null, lockedUntil: null },
        now,
      ),
    ).toBe('unverified');
    expect(
      loginBlockReason({ accountStatus: 'ACTIVE', emailVerified: null, lockedUntil: null }, now),
    ).toBe('unverified');
  });

  it('reports suspended and deletion-requested accounts as suspended', () => {
    expect(
      loginBlockReason({ accountStatus: 'SUSPENDED', emailVerified: new Date(), lockedUntil: null }, now),
    ).toBe('suspended');
    expect(
      loginBlockReason(
        { accountStatus: 'DELETION_REQUESTED', emailVerified: new Date(), lockedUntil: null },
        now,
      ),
    ).toBe('suspended');
  });

  it('allows an active, verified, unlocked account', () => {
    expect(
      loginBlockReason({ accountStatus: 'ACTIVE', emailVerified: new Date(), lockedUntil: null }, now),
    ).toBeNull();
  });
});

describe('requiresSecondFactor', () => {
  it('requires a code for every account that enabled 2FA, not only admins', () => {
    expect(requiresSecondFactor({ twoFactorEnabled: true })).toBe(true);
    expect(requiresSecondFactor({ twoFactorEnabled: false })).toBe(false);
  });
});
