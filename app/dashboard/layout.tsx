import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { isAdminRole } from '@/lib/rbac';
import { DashboardShell } from '@/components/layout/DashboardShell';

export const metadata: Metadata = {
  title: { default: 'لوحة العضو', template: '%s | لوحة العضو' },
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const member = await prisma.member.findUnique({
    where: { id: user.id },
    select: {
      fullName: true,
      tier: true,
      membershipNo: true,
      _count: { select: { notifications: { where: { readAt: null } } } },
    },
  });

  return (
    <DashboardShell
      user={{
        name: member?.fullName ?? user.name,
        tier: member?.tier ?? user.tier,
        membershipNo: member?.membershipNo ?? '—',
      }}
      isAdmin={isAdminRole(user.role)}
      unread={member?._count.notifications ?? 0}
    >
      {children}
    </DashboardShell>
  );
}
