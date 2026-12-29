import { describe, expect, it } from 'vitest';
import { sessionVersion } from '@/server/services/login';

const base = {
  passwordHash: 'argon2-hash',
  accountStatus: 'ACTIVE',
  emailVerified: new Date('2026-01-01T00:00:00Z'),
  role: 'MEMBER',
  twoFactorEnabled: false,
};

describe('sessionVersion', () => {
  it('stays stable across profile-only edits', () => {
    expect(sessionVersion({ ...base })).toBe(sessionVersion({ ...base }));
  });

  it('changes when the password is replaced', () => {
    expect(sessionVersion({ ...base, passwordHash: 'new-hash' })).not.toBe(sessionVersion(base));
  });

  it('changes when the role or account status changes', () => {
    expect(sessionVersion({ ...base, role: 'ADMIN' })).not.toBe(sessionVersion(base));
    expect(sessionVersion({ ...base, accountStatus: 'SUSPENDED' })).not.toBe(sessionVersion(base));
  });

  it('changes when 2FA or the verification timestamp changes', () => {
    expect(sessionVersion({ ...base, twoFactorEnabled: true })).not.toBe(sessionVersion(base));
    expect(sessionVersion({ ...base, emailVerified: new Date('2026-02-01T00:00:00Z') })).not.toBe(
      sessionVersion(base),
    );
    expect(sessionVersion({ ...base, emailVerified: null })).not.toBe(sessionVersion(base));
  });
});