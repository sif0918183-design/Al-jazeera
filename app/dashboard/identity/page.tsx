import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Clock, ShieldAlert } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getDashboardData } from '@/server/services/dashboard';
import { IdentityForm } from '@/components/forms/IdentityForm';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { Badge, statusTone } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';
import { ui } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: 'التحقق من الهوية' };
export const dynamic = 'force-dynamic';

export default async function IdentityPage({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const { submitted } = await searchParams;
  const user = await requireUser('/dashboard/identity');
  const data = await getDashboardData(user.id);
  if (!data) return <Alert tone="error">تعذّر تحميل البيانات.</Alert>;

  const { member, plan } = data;
  const verification = member.verification;
  const approvedCardPayment = member.payments.some((payment) => payment.purpose === 'CARD' && payment.status === 'APPROVED');
  const eligible = member.tier === 'SUPPORTER' ? approvedCardPayment : (plan?.includesCard ?? false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">التحقق من الهوية والبطاقة</h1>
        <p className="mt-2 text-sm text-ink-500">
          يُطلب التحقق مرة واحدة لإصدار البطاقة الإلكترونية. التجديد لا يتطلب إعادة التحقق.
        </p>
      </div>

      {submitted ? <Alert tone="success">تم استلام بياناتك، وهي قيد المراجعة.</Alert> : null}

      {!eligible ? (
        <Alert tone="warning" title="الفئة الحالية لا تتضمن بطاقة">
          {member.tier === 'SUPPORTER'
            ? 'لاستخراج بطاقة العضو العام، يجب اعتماد رسم البطاقة أولاً (50,000 جنيه سوداني).'
            : 'يجب أن تكون العضوية سارية ومعتمدة قبل تقديم بيانات الهوية.'}{' '}
          <Link href={member.tier === 'SUPPORTER' ? '/dashboard/payment?purpose=CARD' : '/dashboard/payment'} className="font-semibold underline">
            {member.tier === 'SUPPORTER' ? 'دفع رسم البطاقة' : 'ترقية العضوية'}
          </Link>
        </Alert>
      ) : null}

      {verification ? (
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {verification.status === 'APPROVED' ? (
                <BadgeCheck className="h-6 w-6 text-emerald-600" aria-hidden />
              ) : verification.status === 'UNDER_REVIEW' ? (
                <Clock className="h-6 w-6 text-amber-600" aria-hidden />
              ) : (
                <ShieldAlert className="h-6 w-6 text-red-600" aria-hidden />
              )}
              <div>
                <p className="font-heading font-bold text-ink">حالة التحقق</p>
                <p className="text-xs text-ink-500">آخر تحديث: {formatDate(verification.reviewedAt ?? verification.createdAt)}</p>
              </div>
            </div>
            <Badge tone={statusTone(verification.status)}>{ui.status[verification.status]}</Badge>
          </div>

          {verification.status === 'REJECTED' && verification.rejectReason ? (
            <Alert tone="error" className="mt-4" title="سبب الرفض">
              {verification.rejectReason}
            </Alert>
          ) : null}

          {verification.status === 'APPROVED' ? (
            <div className="mt-4">
              <ButtonLink href="/dashboard/card" size="sm">
                عرض البطاقة
              </ButtonLink>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {eligible && verification?.status !== 'APPROVED' && verification?.status !== 'UNDER_REVIEW' ? (
        <Panel>
          <h2 className="mb-4 text-lg">بيانات التحقق</h2>
          <IdentityForm />
        </Panel>
      ) : null}
    </div>
  );
}
