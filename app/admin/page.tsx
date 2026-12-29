import Link from 'next/link';
import { AlertTriangle, ArrowLeft, CreditCard, IdCard, Shield, Users, Wallet } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { can } from '@/lib/rbac';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { formatDateTime, formatSdg } from '@/lib/utils';
import { tiers } from '@/lib/i18n/ar';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  const user = await requireAdminAccess();

  const [totalMembers, activeCards, pendingPayments, pendingIdentities, pendingVolunteers] =
    await Promise.all([
      prisma.member.count(),
      prisma.membershipCard.count({ where: { status: 'ACTIVE' } }),
      prisma.payment.count({ where: { status: 'UNDER_REVIEW' } }),
      prisma.identityVerification.count({ where: { status: 'UNDER_REVIEW' } }),
      prisma.volunteerApplication.count({ where: { status: 'UNDER_REVIEW' } }),
    ]);

  const brigadeCount = can(user.role, 'brigade:read') ? await prisma.brigadeRegistration.count() : 0;

  const recentPayments = can(user.role, 'payments:review')
    ? await prisma.payment.findMany({
        where: { status: 'UNDER_REVIEW' },
        orderBy: { createdAt: 'asc' },
        take: 5,
        include: { member: { select: { fullName: true, membershipNo: true } } },
      })
    : [];

  const stats = (
    [
      {
        label: 'إجمالي الأعضاء',
        value: totalMembers,
        icon: Users,
        href: '/admin/members',
        permission: 'members:read',
      },
      {
        label: 'مدفوعات بانتظار المراجعة',
        value: pendingPayments,
        icon: Wallet,
        href: '/admin/payments',
        permission: 'payments:review',
      },
      {
        label: 'هويات بانتظار المراجعة',
        value: pendingIdentities,
        icon: IdCard,
        href: '/admin/identity',
        permission: 'identity:review',
      },
      {
        label: 'بطاقات نشطة',
        value: activeCards,
        icon: CreditCard,
        href: '/admin/cards',
        permission: 'cards:manage',
      },
      {
        label: 'تسجيلات لواء خالد بن الوليد',
        value: brigadeCount,
        icon: Shield,
        href: '/admin/brigade',
        permission: 'brigade:read',
      },
    ] as const
  ).filter((stat) => can(user.role, stat.permission));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">نظرة عامة</h1>
        <p className="mt-2 text-sm text-ink-500">مرحباً {user.name} — ملخص قوائم الانتظار.</p>
      </div>

      {denied ? <Alert tone="warning">لا تملك صلاحية الوصول إلى الصفحة المطلوبة.</Alert> : null}
      {pendingVolunteers > 0 && can(user.role, 'volunteers:review') ? (
        <Alert tone="info" title="طلبات تطوع جديدة">
          لديك {pendingVolunteers} طلب تطوع بانتظار المراجعة.{' '}
          <Link href="/admin/volunteers" className="font-semibold underline">
            مراجعة
          </Link>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-ink-100 bg-white p-5 shadow-soft transition hover:border-primary-200"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <stat.icon className="h-5 w-5" aria-hidden />
            </span>
            <p className="mt-3 font-heading text-2xl font-extrabold text-ink">{stat.value}</p>
            <p className="mt-1 text-xs text-ink-500">{stat.label}</p>
          </Link>
        ))}
      </div>

      {recentPayments.length > 0 ? (
        <Panel>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">أقدم المدفوعات المنتظرة</h2>
            <Link
              href="/admin/payments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600"
            >
              الكل
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
          <ul className="divide-y divide-ink-100">
            {recentPayments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-semibold text-ink">{payment.member.fullName}</p>
                  <p className="text-xs text-ink-500">
                    {payment.member.membershipNo} — {tiers[payment.tier]}
                  </p>
                </div>
                <div className="text-end">
                  <p className="font-semibold text-ink">{formatSdg(payment.transferAmount)}</p>
                  <p className="text-xs text-ink-500">{formatDateTime(payment.createdAt)}</p>
                </div>
                {payment.transferAmount !== payment.expectedAmount ? (
                  <AlertTriangle className="h-4 w-4 text-amber-600" aria-label="المبلغ مختلف عن المتوقع" />
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <Panel>
        <h2 className="text-lg">ملاحظات التشغيل</h2>
        <ul className="mt-3 list-disc space-y-2 ps-6 text-sm leading-7 text-ink-500">
          <li>فصل الصلاحيات: المسؤول المالي يعتمد الدفع، ومسؤول العضوية يعتمد الهوية.</li>
          <li>كل اعتماد أو رفض يُسجَّل في سجل التدقيق مع السبب.</li>
          <li>ملفات الهوية تُعرض عبر روابط موقّعة قصيرة العمر ويُسجَّل كل فتح.</li>
        </ul>
      </Panel>
    </div>
  );
}
