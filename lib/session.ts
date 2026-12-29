import { redirect } from 'next/navigation';
import type { Role } from '@prisma/client';
import { auth } from './auth';
import { prisma } from './db';
import { can, isAdminRole, type Permission } from './rbac';
import { isEmailVerifiedAccount } from '@/server/services/registration';
import { sessionVersion } from '@/server/services/login';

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
  const id = session?.user?.id;
  const tokenVersion = session?.user?.sessionVersion;
  if (!id || typeof tokenVersion !== 'number') return null;

  const member = await prisma.member.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      tier: true,
      accountStatus: true,
      emailVerified: true,
      twoFactorEnabled: true,
      passwordHash: true,
    },
  }).catch(() => null);

  if (!member || !isEmailVerifiedAccount(member.accountStatus, member.emailVerified)) return null;
  if (sessionVersion(member) !== tokenVersion) return null;

  return {
    id: member.id,
    email: member.email,
    name: member.fullName,
    role: member.role,
    tier: member.tier,
    status: member.accountStatus,
    twoFactorEnabled: member.twoFactorEnabled,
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
  if (isAdminRole(user.role) && !user.twoFactorEnabled) redirect('/dashboard/security?require2fa=1');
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
  if (!user.twoFactorEnabled) redirect('/dashboard/security?require2fa=1');
  return user;
}
