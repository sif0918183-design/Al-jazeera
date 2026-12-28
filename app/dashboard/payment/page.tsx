import type { Metadata } from 'next';
import { AlertTriangle, Building2, Copy } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getDashboardData } from '@/server/services/dashboard';
import { getBankDetails, getPlans } from '@/server/services/content';
import { PaymentForm } from '@/components/forms/PaymentForm';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { Badge, statusTone } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { formatDate, formatDateTime, formatSdg } from '@/lib/utils';
import { tiers, ui } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: 'الدفع والاشتراك' };
export const dynamic = 'force-dynamic';

export default async function PaymentPage({ searchParams }: { searchParams: Promise<{ submitted?: string; purpose?: string }> }) {
  const { submitted, purpose } = await searchParams;
  const cardRequest = purpose === 'CARD';
  const user = await requireUser('/dashboard/payment');
  const data = await getDashboardData(user.id);
  const [bank, plans] = await Promise.all([getBankDetails(), getPlans()]);
  if (!data) return <Alert tone="error">تعذّر تحميل بيانات العضوية.</Alert>;

  const cardRequestAllowed = data.member.tier === 'SUPPORTER' && data.member.card?.status !== 'ACTIVE';
  const pending = data.member.payments.find((payment) => payment.status === 'UNDER_REVIEW');
  const rejection = data.member.payments.find((payment) => payment.status === 'REJECTED');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">{cardRequest ? 'دفع رسم استخراج البطاقة' : 'الدفع والاشتراك'}</h1>
        <p className="mt-2 text-sm text-ink-500">
          الدفع يتم بتحويل بنكي يدوي ثم رفع صورة الإشعار. يُراجع الطلب من المسؤول المالي.
        </p>
      </div>

      {submitted ? <Alert tone="success" title="تم استلام الطلب">سيصلك إشعار عند اعتماد الدفع.</Alert> : null}
      {rejection?.reviewNote ? (
        <Alert tone="error" title="تم رفض آخر إشعار">
          {rejection.reviewNote}
        </Alert>
      ) : null}

      <Panel className="border-s-4 border-s-accent-400">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-accent-600" aria-hidden />
          <h2 className="text-lg">بيانات الحساب البنكي</h2>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {[
            ['البنك', bank.name],
            ['رقم الحساب', bank.accountNumber],
            ['المستفيد', bank.beneficiary],
            ['العملة', bank.currency === 'SDG' ? 'جنيه سوداني' : bank.currency],
            ['الطريقة', bank.method],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-surface-muted/60 px-3 py-2.5">
              <dt className="text-xs text-ink-500">{label}</dt>
              <dd className="mt-1 flex items-center justify-between gap-2 font-semibold text-ink">
                <span>{value}</span>
                <CopyButton value={String(value)} />
              </dd>
            </div>
          ))}
        </dl>
      </Panel>

      {cardRequest && !cardRequestAllowed ? (
        <Alert tone="info">رسم استخراج البطاقة مستقل ومتاح للعضو العام فقط. بطاقة فئتك الحالية لا تحتاج إلى هذا الرسم.</Alert>
      ) : pending ? (
        <Alert tone="warning" title="لديك طلب قيد المراجعة">
          طلب {pending.purpose === 'CARD' ? 'استخراج بطاقة' : `اشتراك فئة ${tiers[pending.tier]}`} بمبلغ {formatSdg(pending.transferAmount)} قيد المراجعة منذ{' '}
          {formatDate(pending.createdAt)}. لا يمكن رفع طلب جديد قبل مراجعته.
        </Alert>
      ) : (
        <Panel>
          <h2 className="mb-4 text-lg">{cardRequest ? 'رفع إشعار رسم البطاقة' : 'رفع إشعار التحويل'}</h2>
          <PaymentForm plans={plans} purpose={cardRequest ? 'CARD' : 'MEMBERSHIP'} />
        </Panel>
      )}

      <Panel>
        <h2 className="mb-4 text-lg">سجل المدفوعات</h2>
        {data.member.payments.length === 0 ? (
          <p className="text-sm text-ink-500">{ui.dashboard.noPayments}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs text-ink-500">
                  <th className="py-2 text-start font-semibold">التاريخ</th>
                  <th className="py-2 text-start font-semibold">الفئة</th>
                  <th className="py-2 text-start font-semibold">المبلغ</th>
                  <th className="py-2 text-start font-semibold">المتوقع</th>
                  <th className="py-2 text-start font-semibold">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.member.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="py-3 text-xs text-ink-500">{formatDateTime(payment.createdAt)}</td>
                    <td className="py-3">{payment.purpose === 'CARD' ? 'استخراج بطاقة' : tiers[payment.tier]}</td>
                    <td className="py-3">{formatSdg(payment.transferAmount)}</td>
                    <td className="py-3 text-ink-500">{formatSdg(payment.expectedAmount)}</td>
                    <td className="py-3">
                      <Badge tone={statusTone(payment.status)}>{ui.status[payment.status]}</Badge>
                      {payment.transferAmount !== payment.expectedAmount ? (
                        <AlertTriangle className="ms-1 inline h-3.5 w-3.5 text-amber-600" aria-label="المبلغ مختلف عن المتوقع" />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="text-xs leading-6 text-ink-500">
        <Copy className="me-1 inline h-3 w-3" aria-hidden />
        لا تشارك صورة الإشعار خارج الموقع. الملفات تُخزَّن مشفّرة في حاوية خاصة ولا تُعرض للعامة.
      </p>
    </div>
  );
}
