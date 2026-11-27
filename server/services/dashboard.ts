import { prisma } from '@/lib/db';
import { getMembershipProgress, type MembershipProgress } from './membership';

export async function getDashboardData(memberId: string) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      payments: { orderBy: { createdAt: 'desc' }, take: 10 },
      verification: true,
      card: true,
      notifications: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  });
  if (!member) return null;

  const plan = await prisma.membershipPlan.findUnique({ where: { tier: member.tier } });

  const progress: MembershipProgress = getMembershipProgress({
    accountStatus: member.accountStatus,
    tier: member.tier,
    tierExpiresAt: member.tierExpiresAt,
    planIncludesCard: plan?.includesCard ?? false,
    payment: member.payments[0] ?? null,
    verification: member.verification,
    card: member.card,
  });

  return { member, plan, progress };
}
