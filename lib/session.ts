import { redirect } from 'next/navigation';
import type { Role } from '@prisma/client';
import { auth } from './auth';
import { prisma } from './db';
import { can, isAdminRole, type Permission } from './rbac';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  tier: string;
  status: string;
  twoFactorEnabled: boolean;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    email: session.user.email ?? '',
    name: session.user.name ?? '',
    role: session.user.role,
    tier: session.user.tier,
    status: session.user.status,
    twoFactorEnabled: session.user.twoFactorEnabled,
  };
}

export async function requireUser(returnTo = '/dashboard'): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser('/admin');
  if (!can(user.role, permission)) redirect('/admin?denied=1');
  return user;
}

/**
 * Admin area requires an administrative role *and* an enabled second factor.
 * The flag is re-read from the database so enabling 2FA takes effect immediately.
 */
export async function requireAdminAccess(permission?: Permission): Promise<SessionUser> {
  const user = await requireUser('/admin');
  if (!isAdminRole(user.role)) redirect('/dashboard');
  if (permission && !can(user.role, permission)) redirect('/admin?denied=1');

  const member = await prisma.member
    .findUnique({ where: { id: user.id }, select: { twoFactorEnabled: true, role: true, accountStatus: true } })
    .catch(() => null);

  if (!member?.twoFactorEnabled) redirect('/dashboard/security?require2fa=1');
  if (member.accountStatus !== 'ACTIVE') redirect('/dashboard');
  return { ...user, role: member.role, twoFactorEnabled: member.twoFactorEnabled };
}
