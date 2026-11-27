import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { Panel } from '@/components/ui/Surface';
import { formatNumber, formatSdg, formatDate } from '@/lib/utils';
import { tiers } from '@/lib/i18n/ar';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  await requireAdminAccess('reports:read');

  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalMembers,
    activeMembers,
    byTier,
    expiringSoon,
    pendingPayments,
    pendingIdentity,
    pendingVolunteers,
    approvedThisMonth,
    cardsIssued,
  ] = await Promise.all([
    prisma.member.count(),
    prisma.member.count({ where: { accountStatus: 'ACTIVE' } }),
    prisma.member.groupBy({ by: ['tier'], _count: { _all: true } }),
    prisma.member.count({ where: { tierExpiresAt: { gte: now, lte: in30Days } } }),
    prisma.payment.count({ where: { status: 'UNDER_REVIEW' } }),
    prisma.identityVerification.count({ where: { status: 'UNDER_REVIEW' } }),
    prisma.volunteerApplication.count({ where: { status: 'UNDER_REVIEW' } }),
    prisma.payment.aggregate({
      where: { status: 'APPROVED', reviewedAt: { gte: monthStart } },
      _sum: { transferAmount: true },
      _count: { _all: true },
    }),
    prisma.membershipCard.count({ where: { status: 'ACTIVE' } }),
  ]);

  const tierRows = byTier
    .map((row) => ({ tier: row.tier as string, count: row._count._all }))
    .sort((a, b) => b.count - a.count);

  const stats = [
    { label: 'إجمالي الأعضاء', value: formatNumber(totalMembers) },
    { label: 'أعضاء نشطون', value: formatNumber(activeMembers) },
    { label: 'بطاقات سارية', value: formatNumber(cardsIssued) },
    { label: 'عضوية تنتهي خلال 30 يوماً', value: formatNumber(expiringSoon) },
    { label: 'دفعات بانتظار المراجعة', value: formatNumber(pendingPayments) },
    { label: 'طلبات هوية بانتظار المراجعة', value: formatNumber(pendingIdentity) },
    { label: 'طلبات تطوع بانتظار المراجعة', value: formatNumber(pendingVolunteers) },
    {
      label: 'مدفوعات معتمدة هذا الشهر',
      value: `${formatSdg(approvedThisMonth._sum.transferAmount ?? 0)} — ${formatNumber(approvedThisMonth._count._all)} عملية`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">التقارير</h1>
        <p className="mt-2 text-sm text-ink-500">
          أرقام مباشرة من قاعدة البيانات. تُحسب حالة العضوية والبطاقة وقت القراءة، فلا حاجة إلى مهام مجدولة.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Panel key={stat.label}>
            <p className="text-xs font-semibold text-ink-500">{stat.label}</p>
            <p className="mt-2 font-heading text-xl font-bold text-ink">{stat.value}</p>
          </Panel>
        ))}
      </div>

      <Panel className="overflow-x-auto p-0">
        <h2 className="px-4 py-3 font-heading text-lg font-bold text-ink">التوزيع حسب الفئة</h2>
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="border-y border-ink-100 text-xs text-ink-500">
              <th className="px-4 py-3 text-start font-semibold">الفئة</th>
              <th className="px-4 py-3 text-start font-semibold">عدد الأعضاء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {tierRows.map((row) => (
              <tr key={row.tier}>
                <td className="px-4 py-3 font-semibold text-ink">{tiers[row.tier] ?? row.tier}</td>
                <td className="px-4 py-3 text-ink-500">{formatNumber(row.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <p className="text-xs text-ink-400">آخر تحديث: {formatDate(now)}</p>
    </div>
  );
}
