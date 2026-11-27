import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { BadgeCheck, ShieldX } from 'lucide-react';
import { verifyCardCode } from '@/server/services/card';
import { flags } from '@/lib/env';
import { rateLimit } from '@/lib/rate-limit';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Surface';
import { Badge, statusTone } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { cardStatus, tiers } from '@/lib/i18n/ar';

export const metadata: Metadata = {
  title: 'نتيجة التحقق',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function VerifyCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const limit = await rateLimit(`verify:${ip}`, 30, 60);
  if (!limit.ok) {
    return (
      <>
        <PageHeader eyebrow="التحقق" title="محاولات كثيرة" description="يرجى المحاولة بعد دقيقة." />
      </>
    );
  }

  const result = flags.database ? await verifyCardCode(code).catch(() => null) : null;

  return (
    <>
      <PageHeader
        eyebrow="التحقق"
        title={result ? 'بطاقة صحيحة' : 'بطاقة غير معروفة'}
        description={
          result
            ? 'تم العثور على بطاقة عضوية مطابقة لرمز التحقق.'
            : 'لم يتم العثور على بطاقة مطابقة. تأكد من الرمز أو امسح رمز QR مباشرة.'
        }
      />

      <div className="container-page max-w-xl py-14">
        {result ? (
          <Panel>
            <div className="flex items-center gap-3">
              <BadgeCheck className="h-7 w-7 text-emerald-600" aria-hidden />
              <div>
                <p className="font-heading text-lg font-bold text-ink">{result.name}</p>
                <p className="text-xs text-ink-500">تم التحقق في {formatDate(new Date())}</p>
              </div>
            </div>

            <dl className="mt-6 space-y-3 text-sm">
              {[
                ['رقم العضوية', result.membershipNo],
                ['الفئة', tiers[result.tier] ?? result.tier],
                ['تاريخ الانتهاء', formatDate(result.expiresAt)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-2 border-b border-ink-100 pb-2">
                  <dt className="text-ink-500">{label}</dt>
                  <dd className="font-semibold text-ink">{value}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-2 pt-1">
                <dt className="text-ink-500">الحالة</dt>
                <dd>
                  <Badge tone={statusTone(result.status)}>{cardStatus[result.status]}</Badge>
                </dd>
              </div>
            </dl>

            <p className="mt-5 rounded-xl bg-surface-muted/60 p-3 text-xs leading-6 text-ink-500">
              تعرض هذه الصفحة الحد الأدنى من البيانات للتحقق فقط. لا تحتوي البطاقة على رقم الهوية الوطنية أو بيانات
              الاتصال.
            </p>
          </Panel>
        ) : (
          <Panel className="text-center">
            <ShieldX className="mx-auto h-10 w-10 text-red-500" aria-hidden />
            <p className="mt-3 font-heading text-lg font-bold text-ink">لا توجد بطاقة مطابقة</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-ink-500">
              تحقق من الرمز أو اطلب من حامل البطاقة مسح رمز QR من التطبيق مباشرة.
            </p>
          </Panel>
        )}
      </div>
    </>
  );
}
