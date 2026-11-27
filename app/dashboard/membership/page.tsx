import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { getDashboardData } from '@/server/services/dashboard';
import { getPlans } from '@/server/services/content';
import { PlanCard } from '@/components/cards/PlanCard';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { Badge, statusTone } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';
import { tiers, ui } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: 'العضوية' };
export const dynamic = 'force-dynamic';

export default async function DashboardMembershipPage() {
  const user = await requireUser('/dashboard/membership');
  const data = await getDashboardData(user.id);
  const plans = await getPlans();
  if (!data) return <Alert tone="error">تعذّر تحميل البيانات.</Alert>;

  const { member } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">العضوية</h1>
        <p className="mt-2 text-sm text-ink-500">فئتك الحالية وحالة اشتراكك، وإمكانية الترقية.</p>
      </div>

      <Panel>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-ink-500">الفئة الحالية</p>
            <p className="mt-1 font-heading text-lg font-bold text-ink">{tiers[member.tier]}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">رقم العضوية</p>
            <p className="mt-1 font-heading text-lg font-bold text-ink">{member.membershipNo}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">تاريخ الانتهاء</p>
            <p className="mt-1 font-heading text-lg font-bold text-ink">
              {member.tierExpiresAt ? formatDate(member.tierExpiresAt) : '—'}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Badge tone={statusTone(member.accountStatus)}>{ui.status[member.accountStatus]}</Badge>
          <Badge tone={statusTone(member.tier)}>{tiers[member.tier]}</Badge>
          <ButtonLink href="/dashboard/payment" size="sm">
            ترقية / تجديد
          </ButtonLink>
        </div>
      </Panel>

      <div>
        <h2 className="mb-4 text-lg">الفئات المتاحة</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {plans.map((plan) => (
            <PlanCard key={plan.tier} plan={plan} featured={plan.tier === 'ORGANIZED'} />
          ))}
        </div>
      </div>

      <Alert tone="info">
        العضوية منفصلة عن الدعم المالي ولا تمنح أي صلاحيات سياسية أو تنظيمية. الترقية بين الفئات المدفوعة متاحة،
        ويدفع العضو سعر الفئة الجديدة كاملاً.
      </Alert>
    </div>
  );
}
