import { describe, expect, it } from 'vitest';
import { can, canReviewBoth, isAdminRole, PERMISSIONS } from '@/lib/rbac';

describe('rbac', () => {
  it('gives members no admin permission', () => {
    for (const permission of PERMISSIONS) expect(can('MEMBER', permission)).toBe(false);
    expect(isAdminRole('MEMBER')).toBe(false);
  });

  it('keeps finance and identity review separated', () => {
    expect(can('FINANCE_ADMIN', 'payments:review')).toBe(true);
    expect(can('FINANCE_ADMIN', 'identity:review')).toBe(false);
    expect(can('MEMBERSHIP_ADMIN', 'identity:review')).toBe(true);
    expect(can('MEMBERSHIP_ADMIN', 'payments:review')).toBe(false);
    expect(can('MEMBERSHIP_ADMIN', 'brigade:read')).toBe(true);
    expect(can('FINANCE_ADMIN', 'brigade:read')).toBe(false);
  });

  it('grants super admin every permission', () => {
    for (const permission of PERMISSIONS) expect(can('SUPER_ADMIN', permission)).toBe(true);
  });

  it('treats unknown and empty roles as unprivileged', () => {
    expect(can(null, 'members:read')).toBe(false);
    expect(can(undefined, 'members:read')).toBe(false);
    expect(can('GHOST', 'members:read')).toBe(false);
    expect(isAdminRole('GHOST')).toBe(false);
  });

  it('only super admins may approve payment and identity for one member', () => {
    expect(canReviewBoth('SUPER_ADMIN')).toBe(true);
    expect(canReviewBoth('FINANCE_ADMIN')).toBe(false);
    expect(canReviewBoth('MEMBERSHIP_ADMIN')).toBe(false);
  });
});
