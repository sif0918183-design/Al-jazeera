import type { Role } from '@prisma/client';

export const PERMISSIONS = [
  'members:read',
  'members:manage',
  'brigade:read',
  'payments:review',
  'identity:review',
  'cards:manage',
  'content:manage',
  'volunteers:review',
  'settings:manage',
  'reports:read',
  'audit:read',
  'roles:manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const MATRIX: Record<Role, readonly Permission[]> = {
  MEMBER: [],
  MEMBERSHIP_ADMIN: ['members:read', 'brigade:read', 'identity:review', 'cards:manage'],
  FINANCE_ADMIN: ['members:read', 'payments:review', 'reports:read'],
  CONTENT_EDITOR: ['content:manage'],
  VOLUNTEER_ADMIN: ['volunteers:review'],
  SUPER_ADMIN: [...PERMISSIONS],
};

export const ADMIN_ROLES: readonly Role[] = [
  'MEMBERSHIP_ADMIN',
  'FINANCE_ADMIN',
  'CONTENT_EDITOR',
  'VOLUNTEER_ADMIN',
  'SUPER_ADMIN',
];

export const roleLabels: Record<Role, string> = {
  MEMBER: 'عضو',
  MEMBERSHIP_ADMIN: 'مسؤول عضوية',
  FINANCE_ADMIN: 'مسؤول مالي',
  CONTENT_EDITOR: 'محرر محتوى',
  VOLUNTEER_ADMIN: 'مسؤول تطوع',
  SUPER_ADMIN: 'مسؤول أعلى',
};

export function can(role: Role | string | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  const permissions = MATRIX[role as Role];
  return permissions ? permissions.includes(permission) : false;
}

export function isAdminRole(role: Role | string | null | undefined): boolean {
  return Boolean(role && ADMIN_ROLES.includes(role as Role));
}

/** Separation of duties: nobody but SUPER_ADMIN may approve both payment and identity for one member. */
export function canReviewBoth(role: Role | string | null | undefined): boolean {
  return role === 'SUPER_ADMIN';
}
