import type { Metadata } from 'next';
import Image from 'next/image';
import { Download, ExternalLink, ShieldCheck } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getDashboardData } from '@/server/services/dashboard';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { Badge, statusTone } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { ButtonLink } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';
import { cardStatus, tiers } from '@/lib/i18n/ar';
import { env } from '@/lib/env';

export const metadata: Metadata = { title: 'بطاقتي' };
export const dynamic = 'force-dynamic';

export default async function CardPage() {
  const user = await requireUser('/dashboard/card');
  const data = await getDashboardData(user.id);
  if (!data) return <Alert tone="error">تعذّر تحميل البيانات.</Alert>;

  const { member, plan } = data;
  const card = member.card;
  const approvedCardPayment = member.payments.some((payment) => payment.purpose === 'CARD' && payment.status === 'APPROVED');
  const pendingCardPayment = member.payments.some((payment) => payment.purpose === 'CARD' && payment.status === 'UNDER_REVIEW');
  const verifyUrl = card ? `${env.appUrl}/verify/${card.verifyCode}` : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">بطاقتي الإلكترونية</h1>
        <p className="mt-2 text-sm text-ink-500">
          بطاقة عضوية قابلة للتحقق عبر QR. لا تحتوي على رقم الهوية الوطنية أو بيانات الاتصال.
        </p>
      </div>

      {!card ? (
        <Alert tone="info" title="لم تُصدر البطاقة بعد">
          {member.tier === 'SUPPORTER' || !plan?.includesCard
            ? pendingCardPayment
              ? 'طلب رسم البطاقة قيد المراجعة. ستصدر البطاقة بعد اعتماد الدفع واكتمال التحقق من الهوية.'
              : approvedCardPayment
                ? 'تم اعتماد رسم البطاقة. أكمل التحقق من الهوية أو تواصل مع الإدارة لإصدار البطاقة.'
                : 'يمكنك طلب البطاقة بصورة مستقلة عن اشتراك العضوية مقابل 50,000 جنيه سوداني.'
            : member.verification?.status === 'APPROVED'
              ? 'سيتم إصدار البطاقة تلقائياً. حدّث الصفحة بعد قليل.'
              : 'أكمل التحقق من الهوية ليتم إصدار البطاقة.'}
        </Alert>
      ) : (
        <>
          <Panel className="bg-surface-muted/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary-600" aria-hidden />
                <div>
                  <p className="font-heading font-bold text-ink">{tiers[member.tier]}</p>
                  <p className="text-xs text-ink-500">
                    {cardStatus[card.status]} — تنتهي في {formatDate(card.expiresAt)}
                  </p>
                </div>
              </div>
              <Badge tone={statusTone(card.status)}>{cardStatus[card.status]}</Badge>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-ink-200 bg-white p-2 shadow-lift">
              <Image
                src={`/api/cards/${card.id}/download?format=png`}
                alt={`بطاقة عضوية ${member.membershipNo}`}
                width={1012}
                height={638}
                className="h-auto w-full rounded-xl"
                unoptimized
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={`/api/cards/${card.id}/download?format=pdf`}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white hover:bg-primary-600"
              >
                <Download className="h-4 w-4" aria-hidden />
                تحميل PDF
              </a>
              <a
                href={`/api/cards/${card.id}/download?format=png`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 text-sm font-semibold text-ink-700 hover:border-primary-300"
              >
                <Download className="h-4 w-4" aria-hidden />
                تحميل PNG
              </a>
              {verifyUrl ? (
                <a
                  href={`/verify/${card.verifyCode}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 text-sm font-semibold text-ink-700 hover:border-primary-300"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden />
                  صفحة التحقق
                </a>
              ) : null}
            </div>

            {verifyUrl ? (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2 text-xs">
                <span className="text-ink-500">رابط التحقق:</span>
                <code dir="ltr" className="truncate font-mono text-ink-700">
                  {verifyUrl}
                </code>
                <CopyButton value={verifyUrl} />
              </div>
            ) : null}
          </Panel>

          <div className="text-xs leading-6 text-ink-500">
            البطاقة شخصية وغير قابلة للتحويل. يمكن للإدارة إلغاؤها عند انتهاء العضوية أو مخالفة الشروط.
          </div>
        </>
      )}

      {member.tier === 'SUPPORTER' && !approvedCardPayment && !pendingCardPayment ? (
        <ButtonLink href="/dashboard/payment?purpose=CARD" size="sm" variant="outline">
          طلب استخراج البطاقة
        </ButtonLink>
      ) : null}
    </div>
  );
}
