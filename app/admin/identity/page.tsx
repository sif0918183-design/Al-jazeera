import { ExternalLink } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { getPendingIdentities } from '@/server/services/identity';
import { reviewIdentityAction } from '@/actions/admin';
import { signedFileUrl } from '@/lib/signed-links';
import { Alert } from '@/components/ui/Alert';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge } from '@/components/ui/Badge';
import { ReviewForm } from '@/components/forms/ReviewForm';
import { formatDateTime } from '@/lib/utils';
import { tiers } from '@/lib/i18n/ar';

export const dynamic = 'force-dynamic';

const idTypes: Record<string, string> = {
  NATIONAL_ID: 'هوية وطنية',
  PASSPORT: 'جواز سفر',
  DRIVING_LICENSE: 'رخصة قيادة',
  OTHER: 'أخرى',
};

export default async function AdminIdentityPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const admin = await requireAdminAccess('identity:review');
  const { done } = await searchParams;
  const verifications = await getPendingIdentities();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">مراجعة الهوية</h1>
        <p className="mt-2 text-sm text-ink-500">
          قارن الاسم والصورة مع إثبات الشخصية. كل فتح لصورة يُسجَّل في سجل التدقيق.
        </p>
      </div>

      {done === 'approved' || done === 'rejected' ? (
        <Alert tone="success">
          {done === 'approved'
            ? 'تم اعتماد التحقق من الهوية، ويمكن إصدار البطاقة الآن.'
            : 'تم رفض طلب التحقق وإبلاغ العضو بالسبب.'}
        </Alert>
      ) : null}

      {verifications.length === 0 ? (
        <EmptyState title="لا توجد طلبات تحقق بانتظار المراجعة" />
      ) : (
        <div className="space-y-4">
          {verifications.map((verification) => {
            const photoUrl = verification.photoKey ? signedFileUrl(verification.photoKey, 'identity-photo', admin.id) : null;
            const docUrl = verification.idDocKey ? signedFileUrl(verification.idDocKey, 'identity-document', admin.id) : null;

            return (
              <Panel key={verification.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-heading text-lg font-bold text-ink">{verification.member.fullName}</p>
                    <p className="text-xs text-ink-500">
                      {verification.member.membershipNo} — {tiers[verification.member.tier]}
                    </p>
                  </div>
                  <Badge tone="warning">بانتظار المراجعة</Badge>
                </div>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-xl bg-surface-muted/60 p-3">
                    <dt className="text-xs text-ink-500">نوع الإثبات</dt>
                    <dd className="mt-1 font-semibold text-ink">{idTypes[verification.idType] ?? verification.idType}</dd>
                  </div>
                  <div className="rounded-xl bg-surface-muted/60 p-3">
                    <dt className="text-xs text-ink-500">الاسم كما في الهوية</dt>
                    <dd className="mt-1 font-semibold text-ink">{verification.fullNameOnId}</dd>
                  </div>
                  <div className="rounded-xl bg-surface-muted/60 p-3">
                    <dt className="text-xs text-ink-500">تاريخ الإرسال</dt>
                    <dd className="mt-1 font-semibold text-ink">{formatDateTime(verification.createdAt)}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  {photoUrl ? (
                    <a
                      href={photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 text-xs font-semibold text-ink-700 hover:border-primary-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      الصورة الشخصية
                    </a>
                  ) : null}
                  {docUrl ? (
                    <a
                      href={docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 text-xs font-semibold text-ink-700 hover:border-primary-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      إثبات الشخصية
                    </a>
                  ) : null}
                </div>

                <div className="mt-4">
                  <ReviewForm action={reviewIdentityAction} idName="verificationId" id={verification.id} requireReason />
                </div>
                <p className="mt-3 text-xs text-ink-500">
                  عند الاعتماد تُصدر البطاقة تلقائياً. لا يُعتمد الدفع والهوية لنفس العضو من نفس المسؤول (عدا المسؤول الأعلى).
                </p>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
