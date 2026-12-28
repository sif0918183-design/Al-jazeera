import { AlertTriangle, ExternalLink } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { getPendingPayments } from '@/server/services/payment';
import { reviewPaymentAction } from '@/actions/admin';
import { signedFileUrl } from '@/lib/signed-links';
import { Alert } from '@/components/ui/Alert';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge } from '@/components/ui/Badge';
import { ReviewForm } from '@/components/forms/ReviewForm';
import { formatDate, formatDateTime, formatSdg } from '@/lib/utils';
import { tiers } from '@/lib/i18n/ar';

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const admin = await requireAdminAccess('payments:review');
  const { done } = await searchParams;
  const payments = await getPendingPayments();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">مراجعة الدفع</h1>
        <p className="mt-2 text-sm text-ink-500">
          قارن المبلغ المحوَّل بالمبلغ المتوقع، وافتح الإشعار عبر رابط موقّع قصير العمر.
        </p>
      </div>

      {done === 'approved' || done === 'rejected' ? (
        <Alert tone="success">
          {done === 'approved' ? 'تم اعتماد طلب الدفع. تُحدَّث العضوية فقط عند اعتماد اشتراك، ولا يغيّر رسم البطاقة فئة العضو.' : 'تم رفض إشعار الدفع وإبلاغ العضو بالسبب.'}
        </Alert>
      ) : null}

      {payments.length === 0 ? (
        <EmptyState title="لا توجد مدفوعات بانتظار المراجعة" description="ستظهر الطلبات الجديدة هنا تلقائياً." />
      ) : (
        <div className="space-y-4">
          {payments.map((payment) => {
            const mismatch = payment.transferAmount !== payment.expectedAmount;
            const receiptUrl = signedFileUrl(payment.receiptKey, 'receipt', admin.id);
            return (
              <Panel key={payment.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-heading text-lg font-bold text-ink">{payment.member.fullName}</p>
                    <p className="text-xs text-ink-500">
                      {payment.member.membershipNo} — {payment.member.email}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="warning">بانتظار المراجعة</Badge>
                    <Badge tone="info">{payment.purpose === 'CARD' ? 'رسم استخراج بطاقة' : tiers[payment.tier]}</Badge>
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                  <div className="rounded-xl bg-surface-muted/60 p-3">
                    <dt className="text-xs text-ink-500">المبلغ المتوقع</dt>
                    <dd className="mt-1 font-semibold text-ink">{formatSdg(payment.expectedAmount)}</dd>
                  </div>
                  <div className={mismatch ? 'rounded-xl bg-amber-50 p-3' : 'rounded-xl bg-surface-muted/60 p-3'}>
                    <dt className="text-xs text-ink-500">المبلغ المحوَّل</dt>
                    <dd className="mt-1 font-semibold text-ink">{formatSdg(payment.transferAmount)}</dd>
                  </div>
                  <div className="rounded-xl bg-surface-muted/60 p-3">
                    <dt className="text-xs text-ink-500">تاريخ التحويل</dt>
                    <dd className="mt-1 font-semibold text-ink">{formatDate(payment.transferDate)}</dd>
                  </div>
                  <div className="rounded-xl bg-surface-muted/60 p-3">
                    <dt className="text-xs text-ink-500">رقم المرجع</dt>
                    <dd className="mt-1 font-semibold text-ink">{payment.referenceNo ?? '—'}</dd>
                  </div>
                </dl>

                {mismatch ? (
                  <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4" aria-hidden />
                    تنبيه: المبلغ المحوَّل يختلف عن المبلغ المتوقع.
                  </p>
                ) : null}

                {payment.memberNote ? <p className="mt-3 text-xs leading-6 text-ink-500">ملاحظة العضو: {payment.memberNote}</p> : null}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
                  <a
                    href={receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 text-xs font-semibold text-ink-700 hover:border-primary-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    عرض الإشعار
                  </a>
                  <p className="text-xs text-ink-500">أُرسل في {formatDateTime(payment.createdAt)}</p>
                </div>

                <div className="mt-4">
                  <ReviewForm action={reviewPaymentAction} idName="paymentId" id={payment.id} requireReason />
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
