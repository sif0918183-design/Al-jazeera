import { describe, expect, it } from 'vitest';
import { canAccessFile } from '@/lib/file-access';

const owner = { id: 'member-1', role: 'MEMBER' };
const otherMember = { id: 'member-2', role: 'MEMBER' };
const financeAdmin = { id: 'admin-finance', role: 'FINANCE_ADMIN' };
const membershipAdmin = { id: 'admin-members', role: 'MEMBERSHIP_ADMIN' };
const superAdmin = { id: 'admin-root', role: 'SUPER_ADMIN' };

const PURPOSES = ['receipt', 'identity-photo', 'identity-document', 'card', 'profile-photo'] as const;

describe('file access policy', () => {
  it('lets a member read the files they uploaded', () => {
    for (const purpose of PURPOSES) {
      expect(canAccessFile(purpose, owner.id, owner)).toBe(true);
    }
  });

  it('denies one member access to another member files', () => {
    for (const purpose of PURPOSES) {
      expect(canAccessFile(purpose, owner.id, otherMember)).toBe(false);
    }
  });

  it('denies anonymous access to every purpose', () => {
    for (const purpose of PURPOSES) {
      expect(canAccessFile(purpose, owner.id, null)).toBe(false);
    }
  });

  it('keeps review permissions separated by role', () => {
    expect(canAccessFile('receipt', owner.id, financeAdmin)).toBe(true);
    expect(canAccessFile('receipt', owner.id, membershipAdmin)).toBe(false);
    expect(canAccessFile('identity-document', owner.id, membershipAdmin)).toBe(true);
    expect(canAccessFile('identity-document', owner.id, financeAdmin)).toBe(false);
    expect(canAccessFile('card', owner.id, membershipAdmin)).toBe(true);
    expect(canAccessFile('card', owner.id, financeAdmin)).toBe(false);
  });

  it('lets the super admin review every kind of file', () => {
    for (const purpose of PURPOSES) {
      expect(canAccessFile(purpose, owner.id, superAdmin)).toBe(true);
    }
  });
});
